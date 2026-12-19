import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';

describe('GET /health', () => {
  it('returns status ok', async () => {
    const app = createApp({
      db: createPool('postgresql://localhost:1/none'),
      jwtSecret: 'x'.repeat(32),
      secureCookies: false,
    });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
