import type { Request } from 'express';
import {
  ipKeyGenerator,
  rateLimit,
  type RateLimitRequestHandler,
} from 'express-rate-limit';
import { sendError } from './errors.js';

export interface RateLimits {
  loginPerIp: number;
  loginPerEmail: number;
  registerPerIp: number;
}

export const defaultRateLimits: RateLimits = {
  loginPerIp: 30,
  loginPerEmail: 10,
  registerPerIp: 10,
};

export interface RateLimiters {
  loginPerIp: RateLimitRequestHandler;
  loginPerEmail: RateLimitRequestHandler;
  registerPerIp: RateLimitRequestHandler;
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

function createLimiter(options: {
  windowMs: number;
  limit: number;
  keyGenerator?: (req: Request) => string;
  skipSuccessfulRequests?: boolean;
}): RateLimitRequestHandler {
  return rateLimit({
    ...options,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, 429, 'RATE_LIMITED', 'Too many requests, try again later');
    },
  });
}

function ipKey(req: Request): string {
  return ipKeyGenerator(req.ip ?? '');
}

// Counts attempts per email address, whatever the IP. Without an email in the
// body the request is counted by IP instead.
function emailKey(req: Request): string {
  const email: unknown = req.body?.email;
  if (typeof email === 'string' && email.trim() !== '') {
    return `email:${email.trim().toLowerCase()}`;
  }
  return `ip:${ipKey(req)}`;
}

// Every call creates new counters, so each app instance counts on its own.
export function createRateLimiters(limits: RateLimits): RateLimiters {
  return {
    loginPerIp: createLimiter({
      windowMs: FIFTEEN_MINUTES,
      limit: limits.loginPerIp,
      keyGenerator: ipKey,
    }),
    // Only failed attempts count here, so a user who logs in correctly is
    // never blocked by it.
    loginPerEmail: createLimiter({
      windowMs: FIFTEEN_MINUTES,
      limit: limits.loginPerEmail,
      keyGenerator: emailKey,
      skipSuccessfulRequests: true,
    }),
    registerPerIp: createLimiter({
      windowMs: ONE_HOUR,
      limit: limits.registerPerIp,
      keyGenerator: ipKey,
    }),
  };
}
