import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import type { Pool } from 'pg';
import { errorHandler, notFoundHandler } from './http/errors.js';
import {
  createRateLimiters,
  defaultRateLimits,
  type RateLimits,
} from './http/rate-limits.js';
import { createAuthRouter } from './routes/auth.js';

export interface AppDeps {
  db: Pool;
  jwtSecret: string;
  secureCookies: boolean;
  // Number of proxies in front of the app (0 when none). The client IP for
  // rate limits is read from X-Forwarded-For only when this is set.
  trustProxy?: number;
  rateLimits?: Partial<RateLimits>;
}

export function createApp(deps: AppDeps) {
  const app = express();

  if (deps.trustProxy !== undefined && deps.trustProxy > 0) {
    app.set('trust proxy', deps.trustProxy);
  }
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use(
    '/api/v1/auth',
    createAuthRouter({
      db: deps.db,
      jwtSecret: deps.jwtSecret,
      secureCookies: deps.secureCookies,
      limiters: createRateLimiters({
        ...defaultRateLimits,
        ...deps.rateLimits,
      }),
    }),
  );
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
