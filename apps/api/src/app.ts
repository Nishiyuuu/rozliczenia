import express from 'express';
import helmet from 'helmet';
import type { Pool } from 'pg';
import { errorHandler, notFoundHandler } from './http/errors.js';
import { createAuthRouter } from './routes/auth.js';

export interface AppDeps {
  db: Pool;
}

export function createApp(deps: AppDeps) {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use('/api/v1/auth', createAuthRouter(deps.db));
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
