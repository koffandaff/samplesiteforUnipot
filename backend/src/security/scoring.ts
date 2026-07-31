import { defaultConfig } from './client';

export type DeceptionTier = 'genuine' | 'monitor' | 'selective' | 'full' | 'deep';
export type DeceptionAction = 'serve_real' | 'serve_real_with_tracking' | 'light_deception' | 'serve_honeypot' | 'serve_honeypot_always' | 'deep_bait' | 'isolate';

export interface EvaluateRequest {
  project_id: string;
  ip: string;
  path: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  user_agent?: string;
  session_id?: string;
  include_template?: boolean;
  event_type?: string;
  auth_status?: string;
  response_status?: number;
}

export interface RiskFactor {
  name: string;
  description: string;
  delta: number;
  category: string;
  source: string;
  evidence: Record<string, unknown>;
}

export interface RiskExplanation {
  summary: string;
  risk_before: number;
  risk_delta: number;
  risk_after: number;
  factors: RiskFactor[];
  windows_triggered: unknown[];
  decay_applied: boolean;
  decay_amount: number;
  classification: string | null;
  classification_confidence: number;
}

export interface DecisionResult {
  actor_id: string;
  project_id: string;
  risk_score: number;
  state: string;
  tier: DeceptionTier;
  action: DeceptionAction;
  tracking_inject: boolean;
  honeypot_path: string | null;
  template_category: string;
  explanation: RiskExplanation | null;
  state_changed_at: string | null;
  transitions_count: number;
}

export interface EvaluateResponse {
  success: boolean;
  decision: DecisionResult;
  signals: unknown[];
  risk_event: unknown;
  template: unknown | null;
  latency_ms: number;
}

interface CacheEntry {
  decision: DecisionResult;
  timestamp: number;
}

const decisionCache = new Map<string, CacheEntry>();
const CACHE_TTL = 300_000;

const log = (message: string, data?: unknown) => {
  const prefix = `[SCORING] key=${defaultConfig.apiKey.slice(0, 12)}...`;
  console.log(`${prefix} ${message}`, data || '');
};

export async function getDecision(ip: string, path?: string, userAgent?: string, method?: string): Promise<DecisionResult> {
  if (!defaultConfig.enabled) return fallbackDecision();

  const cached = decisionCache.get(ip);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.decision;
  }

  try {
    const body: EvaluateRequest = {
      project_id: defaultConfig.projectId || 'default',
      ip,
      path: path || '/',
      method: method || 'GET',
      headers: {},
      user_agent: userAgent,
    };

    const url = `${defaultConfig.apiUrl}${defaultConfig.apiPrefix}/deception/evaluate`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': defaultConfig.apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(defaultConfig.timeoutMs),
    });

    if (!res.ok) {
      log(`Evaluate API returned ${res.status}, falling back to serve_real`);
      return fallbackDecision();
    }

    const result = await res.json() as EvaluateResponse;
    if (!result.success) {
      log('Evaluate API returned unsuccessful, falling back');
      return fallbackDecision();
    }

    const decision = result.decision;
    decisionCache.set(ip, { decision, timestamp: Date.now() });
    return decision;
  } catch (err: any) {
    log(`Evaluate API error: ${err.message}, falling back to serve_real`);
    return fallbackDecision();
  }
}

export async function updateScore(ip: string, delta: number, reason: string): Promise<void> {
  if (!defaultConfig.enabled) return;
  try {
    const url = `${defaultConfig.apiUrl}${defaultConfig.apiPrefix}/deception/profile/${encodeURIComponent(ip)}/score`;
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': defaultConfig.apiKey,
      },
      body: JSON.stringify({ delta, reason }),
      signal: AbortSignal.timeout(defaultConfig.timeoutMs / 2),
    });
    invalidateCache(ip);
  } catch (err: any) {
    log(`Score update failed: ${err.message}`);
  }
}

export function invalidateCache(ip: string): void {
  decisionCache.delete(ip);
}

function fallbackDecision(): DecisionResult {
  return {
    actor_id: '',
    project_id: 'default',
    risk_score: 0,
    state: 'NORMAL',
    tier: 'genuine',
    action: 'serve_real',
    tracking_inject: false,
    honeypot_path: null,
    template_category: 'real',
    explanation: null,
    state_changed_at: null,
    transitions_count: 0,
  };
}
