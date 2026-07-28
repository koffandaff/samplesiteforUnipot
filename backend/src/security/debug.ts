import type { SecurityConfig } from './client';

const LOG_PREFIX = '[Security SDK]';

const shouldLog = (level: string, config: SecurityConfig): boolean => {
  const levels = ['debug', 'info', 'warn', 'error'];
  const configIdx = levels.indexOf(config.logLevel);
  const levelIdx = levels.indexOf(level);
  return levelIdx >= configIdx;
};

export const logDebug = (message: string, data?: unknown, config?: SecurityConfig): void => {
  if (config && !shouldLog('debug', config)) return;
  console.log(`${LOG_PREFIX} [DEBUG] ${message}`, data || '');
};

export const logInfo = (message: string, data?: unknown, config?: SecurityConfig): void => {
  if (config && !shouldLog('info', config)) return;
  console.log(`${LOG_PREFIX} ${message}`, data || '');
};

export const logWarn = (message: string, data?: unknown, config?: SecurityConfig): void => {
  if (config && !shouldLog('warn', config)) return;
  console.warn(`${LOG_PREFIX} [WARN] ${message}`, data || '');
};

export const logError = (message: string, data?: unknown, config?: SecurityConfig): void => {
  if (config && !shouldLog('error', config)) return;
  console.error(`${LOG_PREFIX} [ERROR] ${message}`, data || '');
};
