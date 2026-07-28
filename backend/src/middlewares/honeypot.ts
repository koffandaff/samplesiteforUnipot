import { Request, Response, NextFunction } from 'express';
import { defaultConfig } from '../security/client';
import { buildContext } from '../security/context';
import { detect } from '../security/detection';
import { handleDeception } from '../security/deception';
import { getDecision, invalidateCache } from '../security/scoring';

const config = defaultConfig;

interface TelemetryPayload {
  honeypot_id: string;
  honeypot_type: string;
  protocol: string;
  source_ip: string;
  method: string;
  path: string;
  query: string;
  headers: Record<string, string>;
  body?: string;
  user_agent?: string;
  source_port?: number;
  event_type: string;
  attack_type: string | null;
  threats: string[];
  timestamp: string;
  trace_id?: string;
  deception_action?: string;
  deception_score?: number;
  disposition?: string;
  route_classification?: string;
  response_status?: number;
  auth_status?: string;
}

let eventQueue: TelemetryPayload[] = [];
let batchTimeout: ReturnType<typeof setTimeout> | null = null;
const MAX_QUEUE_SIZE = 1000;

const AUTH_PATHS = ['/login', '/auth/login', '/signin', '/register', '/forgot-password', '/reset-password'];

const shouldSkip = (path: string): boolean =>
  path.startsWith('/health') ||
  path.startsWith('/api/v1/monitoring/health') ||
  path.startsWith('/api/v1/monitoring/metrics') ||
  path.startsWith('/api/v1/telemetry') ||
  path === '/favicon.ico';

function getEventType(path: string, responseStatus: number, threats: string[]): string {
  const isAuthPath = AUTH_PATHS.some(a => path === a || path === `/api${a}` || path.startsWith(`/api${a}/`));
  if (isAuthPath) {
    if (responseStatus >= 200 && responseStatus < 300) return 'auth_login_success';
    if (responseStatus === 401 || responseStatus === 403) return 'auth_login_failure';
    return 'auth_attempt';
  }
  if (threats.length > 0) return 'threat_detected';
  return 'request';
}

function getAuthStatus(path: string, responseStatus: number): string | undefined {
  const isAuthPath = AUTH_PATHS.some(a => path === a || path === `/api${a}` || path.startsWith(`/api${a}/`));
  if (!isAuthPath) return undefined;
  if (responseStatus >= 200 && responseStatus < 300) return 'success';
  if (responseStatus === 401 || responseStatus === 403) return 'failure';
  return 'unknown';
}

export const honeypotMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  if (!config.enabled) return next();
  if (shouldSkip(req.path)) return next();

  let rawBody: any = undefined;
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
    rawBody = req.body;
  }

  const ctx = buildContext(req, rawBody);
  const result = detect(ctx);

  // Get decision from backend (scoring is handled by telemetry pipeline)
  const decision = await getDecision(ctx.ip, ctx.path, ctx.userAgent);
  console.log(`[HONEYPOT] Decision for ${ctx.ip} ${ctx.method} ${ctx.path}:`, JSON.stringify({ action: decision.action, disposition: (decision as any).disposition, score: decision.risk_score, state: decision.state }));

  // Capture the real response status by intercepting res.end
  const originalEnd = res.end.bind(res);
  let responseStatus = res.statusCode;

  res.end = function (this: Response, ...args: any[]): Response {
    responseStatus = res.statusCode;
    const r = originalEnd(...args);
    return r;
  } as any;

  // Listen for response finish to capture the actual status code
  res.on('finish', () => {
    responseStatus = res.statusCode;
    const eventType = getEventType(ctx.path, responseStatus, result.threats);
    const authStatus = getAuthStatus(ctx.path, responseStatus);

    const payload: TelemetryPayload = {
      honeypot_id: config.honeypotId,
      honeypot_type: config.honeypotType,
      protocol: req.protocol ? req.protocol.toUpperCase() : 'HTTP',
      source_ip: ctx.ip,
      method: ctx.method,
      path: ctx.path,
      query: Object.entries(ctx.query).map(([k, v]) => `${k}=${v}`).join('&'),
      headers: Object.fromEntries(
        Object.entries(ctx.headers)
          .filter(([_, v]) => v != null)
          .map(([k, v]) => [k, Array.isArray(v) ? v.join(', ') : String(v)])
      ),
      body: typeof ctx.body === 'string' ? ctx.body : undefined,
      user_agent: ctx.userAgent,
      source_port: ctx.sourcePort,
      event_type: eventType,
      attack_type: result.attackType,
      threats: result.threats,
      timestamp: ctx.timestamp,
      trace_id: (req.headers['x-trace-id'] as string) || undefined,
      deception_action: decision.action,
      deception_score: decision.risk_score,
      disposition: (decision as any).disposition,
      route_classification: (decision as any).route_classification,
      response_status: responseStatus,
      auth_status: authStatus,
    };

    enqueueEvent(payload);

    // Invalidate decision cache so next request gets fresh score
    invalidateCache(ctx.ip);

    log(`📤 CAPTURED ${req.method} ${req.path} ⇒ ${responseStatus} from ${ctx.ip}`, {
      event_type: eventType,
      auth_status: authStatus,
      attack_type: result.attackType,
      threats: result.threats,
      deception_action: decision.action,
      deception_score: decision.risk_score,
      queue_size: eventQueue.length,
    });
  });

  return handleDeception(req, res, next, decision);
};

const log = (message: string, data?: unknown) => {
  const prefix = `[SAMPLESITE → BACKEND] key=${config.apiKey.slice(0, 12)}...`;
  console.log(`${prefix} ${message}`, data || '');
};

const fetchWithTimeout = async (url: string, options: RequestInit, timeoutMs: number) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
};

const logResponse = async (response: globalThis.Response) => {
  if (!response.ok) {
    const text = await response.text().catch(() => 'unknown');
    log(`✗ BACKEND REJECTED ingestBatch (${response.status})`, text.slice(0, 500));
  } else {
    const data: any = await response.json().catch(() => ({}));
    log(`✓ BACKEND ACCEPTED ingestBatch`, {
      event_id: data?.data?.event_id || 'n/a',
      trace_id: data?.trace_id || 'n/a',
    });
  }
};

const ingestBatch = async (events: TelemetryPayload[]) => {
  if (!config.enabled || events.length === 0) return;
  try {
    const res = await fetchWithTimeout(
      `${config.apiUrl}${config.apiPrefix}/telemetry/ingest/batch`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': config.apiKey,
        },
        body: JSON.stringify({ events }),
      },
      config.timeoutMs,
    );
    await logResponse(res);
  } catch (error: any) {
    log('Failed to ingest batch', error.message);
  }
};

const flushBatch = async () => {
  if (batchTimeout) {
    clearTimeout(batchTimeout);
    batchTimeout = null;
  }
  const eventsToFlush = [...eventQueue];
  eventQueue = [];
  if (eventsToFlush.length > 0) {
    const paths = eventsToFlush.map(e => `${e.method} ${e.path}`).join(', ');
    log(`📦 FLUSHING ${eventsToFlush.length} events`, { events: paths });
    await ingestBatch(eventsToFlush);
  }
};

const enqueueEvent = (event: TelemetryPayload) => {
  if (!config.enabled) return;
  if (eventQueue.length >= MAX_QUEUE_SIZE) {
    log(`⚠ QUEUE FULL (${MAX_QUEUE_SIZE}), dropping oldest event`);
    eventQueue.shift();
  }
  eventQueue.push(event);
  if (eventQueue.length >= config.batchSize) {
    flushBatch();
  } else if (!batchTimeout) {
    batchTimeout = setTimeout(() => flushBatch(), config.batchIntervalMs);
  }
};
