import { Request } from 'express';

export interface RequestContext {
  method: string;
  path: string;
  originalUrl: string;
  query: Record<string, any>;
  body: any;
  params: Record<string, string>;
  cookies: Record<string, string>;
  headers: Record<string, string | string[] | undefined>;
  ip: string;
  userAgent: string;
  referer: string;
  sourcePort: number | undefined;
  timestamp: string;
}

export function buildContext(req: Request, rawBody?: any): RequestContext {
  const bodyStr = rawBody
    ? (typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody))
    : undefined;

  return {
    method: req.method,
    path: req.path,
    originalUrl: req.originalUrl || req.url,
    query: (req.query as Record<string, any>) || {},
    body: bodyStr,
    params: req.params || {},
    cookies: req.cookies || {},
    headers: req.headers as Record<string, string | string[] | undefined>,
    ip: (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || '127.0.0.1',
    userAgent: (req.headers['user-agent'] as string) || '',
    referer: (req.headers['referer'] as string) || '',
    sourcePort: req.socket.remotePort,
    timestamp: new Date().toISOString(),
  };
}
