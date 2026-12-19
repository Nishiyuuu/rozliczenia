import { Router } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import { createCsrfToken } from '../auth/csrf.js';
import { InvalidCredentialsError, loginUser } from '../auth/login.js';
import { toPublicUser } from '../auth/public-user.js';
import { EmailTakenError, registerUser } from '../auth/register.js';
import { loginSchema, registerSchema } from '../auth/schemas.js';
import { TOKEN_TTL_SECONDS, signToken } from '../auth/token.js';
import { sendError } from '../http/errors.js';
import {
  AUTH_COOKIE,
  authCookieOptions,
  createCsrfGuard,
  createRequireAuth,
  getUserId,
} from '../http/auth.js';
import type { RateLimiters } from '../http/rate-limits.js';
import { findUserById } from '../repositories/users.js';

export interface AuthRouterDeps {
  db: Pool;
  jwtSecret: string;
  secureCookies: boolean;
  limiters: RateLimiters;
}

export function createAuthRouter(deps: AuthRouterDeps): Router {
  const { db, jwtSecret, secureCookies, limiters } = deps;
  const router = Router();
  const requireAuth = createRequireAuth(jwtSecret);
  const csrfGuard = createCsrfGuard(jwtSecret);

  router.post('/register', limiters.registerPerIp, async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid input',
        z.flattenError(parsed.error).fieldErrors,
      );
      return;
    }

    try {
      const user = await registerUser(db, parsed.data);
      res.status(201).json({ user });
    } catch (error) {
      if (error instanceof EmailTakenError) {
        sendError(res, 409, 'EMAIL_TAKEN', 'Email is already registered');
        return;
      }

      throw error;
    }
  });

  router.post(
    '/login',
    limiters.loginPerIp,
    limiters.loginPerEmail,
    async (req, res) => {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        sendError(
          res,
          400,
          'VALIDATION_ERROR',
          'Invalid input',
          z.flattenError(parsed.error).fieldErrors,
        );
        return;
      }

      try {
        const user = await loginUser(
          db,
          parsed.data.email,
          parsed.data.password,
        );
        const token = await signToken(user.id, jwtSecret);
        res.cookie(AUTH_COOKIE, token, {
          ...authCookieOptions(secureCookies),
          maxAge: TOKEN_TTL_SECONDS * 1000,
        });
        res.json({ user, csrfToken: createCsrfToken(user.id, jwtSecret) });
      } catch (error) {
        if (error instanceof InvalidCredentialsError) {
          sendError(res, 401, 'UNAUTHENTICATED', 'Invalid email or password');
          return;
        }

        throw error;
      }
    },
  );

  router.post('/logout', requireAuth, csrfGuard, (_req, res) => {
    res.clearCookie(AUTH_COOKIE, authCookieOptions(secureCookies));
    res.status(204).end();
  });

  router.get('/me', requireAuth, async (_req, res) => {
    const userId = getUserId(res);
    const user = await findUserById(db, userId);
    if (user === undefined) {
      res.clearCookie(AUTH_COOKIE, authCookieOptions(secureCookies));
      sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required');
      return;
    }
    res.json({
      user: toPublicUser(user),
      csrfToken: createCsrfToken(userId, jwtSecret),
    });
  });

  return router;
}
