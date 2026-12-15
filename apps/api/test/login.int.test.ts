import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { createPool } from '../src/db/pool.js';
import { registerUser } from '../src/auth/register.js';
import { loginUser, InvalidCredentialsError } from '../src/auth/login.js';

const pool = createPool(process.env.TEST_DATABASE_URL ?? '');
const valid = {
  email: 'a@x.pl',
  password: '12345678',
  displayName: 'Vlad',
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});
afterAll(async () => {
  await pool.end();
});

describe('login user', () => {
  it('returns the public user for correct credentials', async () => {
    await registerUser(pool, valid);
    const result = await loginUser(pool, valid.email, valid.password);
    expect(result).toEqual({
      id: expect.any(String),
      email: valid.email,
      displayName: valid.displayName,
      createdAt: expect.any(Date),
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('rejects a wrong password', async () => {
    await registerUser(pool, valid);
    const result = loginUser(pool, valid.email, 'sdgsdgsdgs');
    await expect(result).rejects.toThrow(InvalidCredentialsError);
  });

  it('rejects an unknown email with the same error', async () => {
    const result = loginUser(pool, 'nobody@x.pl', 'sdgsdgsdgs');
    await expect(result).rejects.toThrow(InvalidCredentialsError);
  });

  it('accepts the email in a different case', async () => {
    await registerUser(pool, valid);
    const result = await loginUser(pool, 'A@X.PL', valid.password);
    expect(result).toEqual({
      id: expect.any(String),
      email: valid.email,
      displayName: valid.displayName,
      createdAt: expect.any(Date),
    });
  });
});
