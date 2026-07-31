export interface SecurityConfig {
  apiUrl: string;
  apiKey: string;
  honeypotId: string;
  honeypotType: string;
  apiPrefix: string;
  enabled: boolean;
  maxBodyLength: number;
  batchSize: number;
  batchIntervalMs: number;
  timeoutMs: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  projectId: string;
}

export const defaultConfig: SecurityConfig = {
  apiUrl: process.env.UNIVERSAL_BACKEND_URL || 'http://localhost:8000',
  apiKey: process.env.PROJECT_API_KEY || '',
  honeypotId: 'samplesite',
  honeypotType: 'web_application',
  apiPrefix: '/api/v1',
  enabled: process.env.ENABLE_DECEPTION_BACKEND !== 'false',
  maxBodyLength: 4096,
  batchSize: 10,
  batchIntervalMs: 2000,
  timeoutMs: 5000,
  logLevel: 'info',
  projectId: process.env.PROJECT_ID || 'default',
};
