import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { errorHandler, notFoundHandler } from '../src/http/errors.js';

// The pool connects lazily, so these tests need no database.
const app = createApp({ db: createPool('postgresql://localhost:1/none') });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error responses', () => {
  it('returns 404 in the common format for an unknown route', async () => {
    const res = await request(app).get('/api/v1/nothing-here');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Not found' },
    });
  });

  it('returns 400 for a body that is not valid JSON', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request body is not valid JSON',
      },
    });
  });

  it('returns 500 without internal details for an unexpected error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = express();
    broken.get('/sync', () => {
      throw new Error('password=hunter2 at db.internal:5432');
    });
    broken.get('/async', async () => {
      await Promise.resolve();
      throw new Error('password=hunter2 at db.internal:5432');
    });
    broken.use(notFoundHandler);
    broken.use(errorHandler);

    for (const path of ['/sync', '/async']) {
      const res = await request(broken).get(path);

      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: { code: 'INTERNAL', message: 'Internal server error' },
      });
      expect(JSON.stringify(res.body)).not.toContain('hunter2');
    }
  });
});
