import type { CookieOptions, RequestHandler, Response } from 'express';
import { isValidCsrfToken } from '../auth/csrf.js';
import { verifyToken } from '../auth/token.js';
import { sendError } from './errors.js';

export const AUTH_COOKIE = 'token';
export const CSRF_HEADER = 'x-csrf-token';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function authCookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, secure, sameSite: 'strict', path: '/' };
}

export function getUserId(res: Response): string {
  const userId: unknown = res.locals['userId'];
  if (typeof userId !== 'string') {
    throw new Error('requireAuth did not run before this handler');
  }
  return userId;
}

// Reads the token from the cookie, checks it and stores the user id in
// res.locals for the handlers that come next.
export function createRequireAuth(secret: string): RequestHandler {
  return async (req, res, next) => {
    const token: unknown = req.cookies?.[AUTH_COOKIE];
    if (typeof token !== 'string') {
      sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required');
      return;
    }
    try {
      res.locals['userId'] = await verifyToken(token, secret);
    } catch {
      sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required');
      return;
    }
    next();
  };
}

// Requests that change data must carry the CSRF token in a header.
// A page of another site cannot read it, so it cannot forge the request.
// Use it after requireAuth.
export function createCsrfGuard(secret: string): RequestHandler {
  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    if (isValidCsrfToken(req.get(CSRF_HEADER), getUserId(res), secret)) {
      next();
      return;
    }
    sendError(res, 403, 'FORBIDDEN', 'Invalid CSRF token');
  };
}
