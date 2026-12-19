import type { Pool } from 'pg';
import { createApp, type AppDeps } from '../src/app.js';

export const testSecret = 'x'.repeat(32);

// Limits are high by default, so ordinary tests never run into them.
export function createTestApp(
  db: Pool,
  secureCookies = false,
  overrides: Partial<AppDeps> = {},
) {
  return createApp({
    db,
    jwtSecret: testSecret,
    secureCookies,
    rateLimits: { loginPerIp: 1000, loginPerEmail: 1000, registerPerIp: 1000 },
    ...overrides,
  });
}
