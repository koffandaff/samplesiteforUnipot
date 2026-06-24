import 'module-alias/register';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from '@/config';
import { connectDatabase } from '@/config/database';
import { logger } from '@/config/logger';
import { generalLimiter } from '@/middlewares/rateLimiter';
import { errorHandler } from '@/middlewares/errorHandler';
import routes from '@/routes';

const app = express();

app.use(helmet());
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Device-Id', 'X-Request-Id'],
}));
app.use(cookieParser(config.cookie.secret));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/api', generalLimiter);

app.use((req, _res, next) => {
  const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  (req as any).requestId = requestId;
  next();
});

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'NovaBank API is running',
    data: {
      environment: config.env,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
    errors: null,
  });
});

app.use('/api', routes);

app.use(errorHandler);

let server: ReturnType<typeof app.listen>;

async function start(): Promise<void> {
  try {
    await connectDatabase();

    server = app.listen(config.port, () => {
      logger.info(`NovaBank API server started on port ${config.port} in ${config.env} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

async function gracefulShutdown(signal: string): Promise<void> {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
    });
  }

  logger.info('Graceful shutdown completed');
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
});

if (process.env.NODE_ENV !== 'test') {
  start();
}

export { app, start };
export default app;
