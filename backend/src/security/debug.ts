import { defaultConfig } from './client';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

function shouldLog(level: LogLevel): boolean {
  return LEVELS[level] >= LEVELS[defaultConfig.logLevel];
}

export function logDebug(message: string, data?: unknown): void {
  if (shouldLog('debug')) {
    console.log(`[HONEYPOT] ${message}`, data || '');
  }
}

export function logInfo(message: string, data?: unknown): void {
  if (shouldLog('info')) {
    console.log(`[HONEYPOT] ${message}`, data || '');
  }
}

export function logWarn(message: string, data?: unknown): void {
  if (shouldLog('warn')) {
    console.warn(`[HONEYPOT] ${message}`, data || '');
  }
}

export function logError(message: string, data?: unknown): void {
  if (shouldLog('error')) {
    console.error(`[HONEYPOT] ${message}`, data || '');
  }
}
