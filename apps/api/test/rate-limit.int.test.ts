import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { registerUser } from '../src/auth/register.js';
import { createPool } from '../src/db/pool.js';
import { createTestApp } from './helpers.js';

const login = '/api/v1/auth/login';
const register = '/api/v1/auth/register';
const valid = { email: 'a@x.pl', password: '12345678', displayName: 'Vlad' };
const credentials = { email: valid.email, password: valid.password };
const wrong = { email: valid.email, password: 'wrong-password' };

const dbUrl = process.env['TEST_DATABASE_URL'];
if (dbUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is not set');
}
const pool = createPool(dbUrl);

beforeEach(async () => {
  await pool.query('DELETE FROM users');
  await registerUser(pool, valid);
});
afterAll(async () => {
  await pool.end();
});

describe('rate limit on login by email', () => {
  it('blocks an email after too many failed attempts', async () => {
    const app = createTestApp(pool, false, {
      rateLimits: { loginPerEmail: 3, loginPerIp: 1000 },
    });

    for (let i = 0; i < 3; i++) {
      expect((await request(app).post(login).send(wrong)).status).toBe(401);
    }
    const blocked = await request(app).post(login).send(wrong);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests, try again later',
      },
    });
  });

  it('blocks the same email written in another case', async () => {
    const app = createTestApp(pool, false, {
      rateLimits: { loginPerEmail: 2, loginPerIp: 1000 },
    });

    await request(app).post(login).send(wrong);
    await request(app)
      .post(login)
      .send({ ...wrong, email: 'A@X.PL' });
    const blocked = await request(app).post(login).send(wrong);

    expect(blocked.status).toBe(429);
  });

  it('does not block other emails', async () => {
    const app = createTestApp(pool, false, {
      rateLimits: { loginPerEmail: 1, loginPerIp: 1000 },
    });

    await request(app).post(login).send(wrong);
    const other = await request(app)
      .post(login)
      .send({ email: 'other@x.pl', password: 'wrong-password' });

    expect(other.status).toBe(401);
  });

  it('does not count successful logins', async () => {
    const app = createTestApp(pool, false, {
      rateLimits: { loginPerEmail: 2, loginPerIp: 1000 },
    });

    for (let i = 0; i < 5; i++) {
      expect((await request(app).post(login).send(credentials)).status).toBe(
        200,
      );
    }
  });
});

describe('rate limit by IP', () => {
  it('blocks login requests from one IP', async () => {
    const app = createTestApp(pool, false, {
      rateLimits: { loginPerIp: 2, loginPerEmail: 1000 },
    });

    await request(app).post(login).send(credentials);
    await request(app).post(login).send(credentials);
    const blocked = await request(app).post(login).send(credentials);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } });
  });

  it('blocks registration requests from one IP', async () => {
    const app = createTestApp(pool, false, {
      rateLimits: { registerPerIp: 2 },
    });

    const statuses: number[] = [];
    for (const email of ['b@x.pl', 'c@x.pl', 'd@x.pl']) {
      const res = await request(app)
        .post(register)
        .send({ ...valid, email });
      statuses.push(res.status);
    }

    expect(statuses).toEqual([201, 201, 429]);
  });

  it('tells clients apart by X-Forwarded-For behind a trusted proxy', async () => {
    const app = createTestApp(pool, false, {
      trustProxy: 1,
      rateLimits: { loginPerIp: 1, loginPerEmail: 1000 },
    });

    const first = await request(app)
      .post(login)
      .set('X-Forwarded-For', '203.0.113.1')
      .send(credentials);
    const second = await request(app)
      .post(login)
      .set('X-Forwarded-For', '203.0.113.2')
      .send(credentials);
    const firstAgain = await request(app)
      .post(login)
      .set('X-Forwarded-For', '203.0.113.1')
      .send(credentials);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(firstAgain.status).toBe(429);
  });
});
