import type { Pool } from 'pg';
import { createApp } from '../src/app.js';

export const testSecret = 'x'.repeat(32);

export function createTestApp(db: Pool, secureCookies = false) {
  return createApp({ db, jwtSecret: testSecret, secureCookies });
}
