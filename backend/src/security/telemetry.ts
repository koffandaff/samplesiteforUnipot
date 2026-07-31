import { Request } from 'express';
import type { SecurityConfig } from './client';

export interface TelemetryEvent {
  honeypot_id: string;
  honeypot_type: string;
  protocol: string;
  source_ip: string;
  timestamp: string;
  session_id?: string;
  event_type: string;
  method: string;
  path: string;
  query?: string;
  headers: Record<string, string>;
  body?: string;
  user_agent?: string;
  source_port?: number;
  attack_type?: string;
  tags?: string[];
  trace_id?: string;
}

const sanitizeHeaders = (rawHeaders: Record<string, any>): Record<string, string> => {
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawHeaders || {})) {
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) {
      cleaned[key] = value.filter(v => v != null).join(', ');
    } else if (typeof value === 'string') {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

export const buildEventFromRequest = (req: Request, config: SecurityConfig, body?: any): TelemetryEvent => {
  let bodyStr: string | undefined;
  if (body) {
    bodyStr = typeof body === 'string' ? body : JSON.stringify(body);
    if (bodyStr.length > config.maxBodyLength) {
      bodyStr = bodyStr.substring(0, config.maxBodyLength);
    }
  }

  const sourceIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.socket.remoteAddress
    || '127.0.0.1';

  const queryStr = req.url.includes('?') ? req.url.substring(req.url.indexOf('?') + 1) : '';

  return {
    honeypot_id: config.honeypotId,
    honeypot_type: config.honeypotType,
    protocol: req.protocol ? req.protocol.toUpperCase() : 'HTTP',
    source_ip: sourceIp,
    method: req.method,
    path: req.originalUrl || req.path,
    query: queryStr,
    headers: sanitizeHeaders(req.headers),
    body: bodyStr,
    user_agent: req.headers['user-agent'] as string,
    source_port: req.socket.remotePort,
    event_type: 'request',
    timestamp: new Date().toISOString(),
    trace_id: (req.headers['x-trace-id'] as string) || undefined,
  };
};

export const createTelemetryPayload = (
  event: TelemetryEvent,
  _config: SecurityConfig,
): Record<string, unknown> => ({
  honeypot_id: event.honeypot_id,
  honeypot_type: event.honeypot_type,
  protocol: event.protocol,
  source_ip: event.source_ip,
  method: event.method,
  path: event.path,
  query: event.query,
  headers: event.headers,
  body: event.body,
  user_agent: event.user_agent,
  source_port: event.source_port,
  event_type: event.event_type,
  timestamp: event.timestamp,
  trace_id: event.trace_id,
});
