import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import type { Pool } from 'pg';
import { errorHandler, notFoundHandler } from './http/errors.js';
import { createAuthRouter } from './routes/auth.js';

export interface AppDeps {
  db: Pool;
  jwtSecret: string;
  secureCookies: boolean;
}

export function createApp(deps: AppDeps) {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use(
    '/api/v1/auth',
    createAuthRouter({
      db: deps.db,
      jwtSecret: deps.jwtSecret,
      secureCookies: deps.secureCookies,
    }),
  );
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
