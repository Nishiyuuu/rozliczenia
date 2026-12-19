import request from 'supertest';
import type { Response } from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createCsrfToken } from '../src/auth/csrf.js';
import { registerUser } from '../src/auth/register.js';
import { signToken, verifyToken } from '../src/auth/token.js';
import { createPool } from '../src/db/pool.js';
import { createTestApp, testSecret } from './helpers.js';

const login = '/api/v1/auth/login';
const logout = '/api/v1/auth/logout';
const me = '/api/v1/auth/me';
const valid = { email: 'a@x.pl', password: '12345678', displayName: 'Vlad' };
const credentials = { email: valid.email, password: valid.password };

const dbUrl = process.env['TEST_DATABASE_URL'];
if (dbUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is not set');
}
const pool = createPool(dbUrl);
const app = createTestApp(pool);

function authCookie(res: Response): string {
  const header = res.headers['set-cookie'];
  const cookies = Array.isArray(header) ? header : [];
  const found = cookies.find((cookie) => cookie.startsWith('token='));
  if (found === undefined) {
    throw new Error('The response did not set the token cookie');
  }
  return found;
}

beforeEach(async () => {
  await pool.query('DELETE FROM users');
  await registerUser(pool, valid);
});
afterAll(async () => {
  await pool.end();
});

describe('POST /api/v1/auth/login', () => {
  it('returns the user and a csrf token', async () => {
    const res = await request(app).post(login).send(credentials);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: {
        id: expect.any(String),
        email: 'a@x.pl',
        displayName: 'Vlad',
        createdAt: expect.any(String),
      },
      csrfToken: createCsrfToken(res.body.user.id, testSecret),
    });
  });

  it('sets a token cookie that is httpOnly and SameSite', async () => {
    const res = await request(app).post(login).send(credentials);
    const cookie = authCookie(res);
    const tokenValue = cookie.split(';')[0]?.slice('token='.length) ?? '';

    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/');
    expect(cookie).not.toContain('Secure');
    await expect(verifyToken(tokenValue, testSecret)).resolves.toBe(
      res.body.user.id,
    );
  });

  it('adds the Secure flag when secure cookies are on', async () => {
    const secureApp = createTestApp(pool, true);

    const res = await request(secureApp).post(login).send(credentials);

    expect(authCookie(res)).toContain('Secure');
  });

  it('accepts the email in a different case', async () => {
    const res = await request(app)
      .post(login)
      .send({ ...credentials, email: 'A@X.PL' });

    expect(res.status).toBe(200);
  });

  it('does not leak the password or its hash', async () => {
    const res = await request(app).post(login).send(credentials);
    const text = JSON.stringify(res.body);

    expect(text).not.toContain('12345678');
    expect(text).not.toContain('argon2');
    expect(text).not.toContain('passwordHash');
  });

  it('answers the same way for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post(login)
      .send({ ...credentials, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post(login)
      .send({ ...credentials, email: 'nobody@x.pl' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Invalid email or password',
      },
    });
    expect(unknownEmail.body).toEqual(wrongPassword.body);
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
    expect(unknownEmail.headers['set-cookie']).toBeUndefined();
  });

  it('returns 400 for missing or invalid fields', async () => {
    const empty = await request(app).post(login);
    const noPassword = await request(app).post(login).send({ email: 'a@x.pl' });
    const wrongType = await request(app)
      .post(login)
      .send({ email: 'a@x.pl', password: 12345678 });

    for (const res of [empty, noPassword, wrongType]) {
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    }
  });
});

describe('GET /api/v1/auth/me', () => {
  it('returns the logged in user and the csrf token', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post(login).send(credentials);

    const res = await agent.get(me);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: loginRes.body.user,
      csrfToken: loginRes.body.csrfToken,
    });
  });

  it('returns 401 without a cookie', async () => {
    const res = await request(app).get(me);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('returns 401 for a garbage cookie', async () => {
    const res = await request(app).get(me).set('Cookie', 'token=garbage');

    expect(res.status).toBe(401);
  });

  it('returns 401 for a token signed with another secret', async () => {
    const token = await signToken('user-1', 'y'.repeat(32));

    const res = await request(app).get(me).set('Cookie', `token=${token}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 for an expired token', async () => {
    const loginRes = await request(app).post(login).send(credentials);
    const token = await signToken(loginRes.body.user.id, testSecret, -10);

    const res = await request(app).get(me).set('Cookie', `token=${token}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 and clears the cookie when the user no longer exists', async () => {
    const agent = request.agent(app);
    await agent.post(login).send(credentials);
    await pool.query('DELETE FROM users');

    const res = await agent.get(me);

    expect(res.status).toBe(401);
    expect(authCookie(res)).toMatch(/^token=;/);
  });
});

describe('POST /api/v1/auth/logout', () => {
  it('returns 401 without a cookie', async () => {
    const res = await request(app)
      .post(logout)
      .set('X-CSRF-Token', createCsrfToken('user-1', testSecret));

    expect(res.status).toBe(401);
  });

  it('returns 403 without the csrf token and keeps the session', async () => {
    const agent = request.agent(app);
    await agent.post(login).send(credentials);

    const res = await agent.post(logout);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
    expect((await agent.get(me)).status).toBe(200);
  });

  it('returns 403 for the csrf token of another user', async () => {
    const agent = request.agent(app);
    await agent.post(login).send(credentials);

    const res = await agent
      .post(logout)
      .set('X-CSRF-Token', createCsrfToken('someone-else', testSecret));

    expect(res.status).toBe(403);
  });

  it('clears the cookie and ends the session with the csrf token', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post(login).send(credentials);

    const res = await agent
      .post(logout)
      .set('X-CSRF-Token', loginRes.body.csrfToken);

    expect(res.status).toBe(204);
    expect(authCookie(res)).toMatch(/^token=;/);
    expect((await agent.get(me)).status).toBe(401);
  });
});
