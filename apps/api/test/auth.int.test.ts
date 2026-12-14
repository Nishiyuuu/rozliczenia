import { afterAll, beforeEach, describe, it, expect } from 'vitest';
import { createPool } from '../src/db/pool.js';
import request from 'supertest';

import { createApp } from '../src/app.js';
const url = '/api/v1/auth/register';
const valid = { email: 'a@x.pl', password: '12345678', displayName: 'Vlad' };
const dbUrl = process.env['TEST_DATABASE_URL'];
if (dbUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is not set');
}
const pool = createPool(dbUrl);
const app = createApp({ db: pool });

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});
afterAll(async () => {
  await pool.end();
});

describe('POST /api/v1/auth/register', () => {
  it('creates a user and returns it', async () => {
    const res = await request(app).post(url).send(valid);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      user: {
        id: expect.any(String),
        email: 'a@x.pl',
        displayName: 'Vlad',
        createdAt: expect.any(String),
      },
    });
  });

  it('does not leak the password or its hash', async () => {
    const res = await request(app).post(url).send(valid);
    const text = JSON.stringify(res.body);

    expect(res.status).toBe(201);
    expect(text).not.toContain('12345678');
    expect(text).not.toContain('argon2');
  });

  it('returns 400 for invalid data', async () => {
    const res = await request(app)
      .post(url)
      .send({ ...valid, email: 'nope' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns 400 when the body is missing', async () => {
    const res = await request(app).post(url);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns 409 for a taken email', async () => {
    await request(app).post(url).send(valid);
    const res = await request(app)
      .post(url)
      .send({ ...valid, email: 'A@X.PL' });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: { code: 'EMAIL_TAKEN' } });
  });
});
