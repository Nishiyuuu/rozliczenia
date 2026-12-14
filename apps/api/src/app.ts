import express from 'express';
import type { Pool } from 'pg';
import { createAuthRouter } from './routes/auth.js';

export interface AppDeps {
  db: Pool;
}

export function createApp(deps: AppDeps) {
  const app = express();

  app.use(express.json());
  app.use('/api/v1/auth', createAuthRouter(deps.db));
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
}
