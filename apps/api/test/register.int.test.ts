import { afterAll, beforeEach, describe, it, expect } from 'vitest';
import { EmailTakenError, registerUser } from '../src/auth/register.js';
import { createPool } from '../src/db/pool.js';

const url = process.env['TEST_DATABASE_URL'];
if (url === undefined) {
  throw new Error('TEST_DATABASE_URL is not set');
}

const pool = createPool(url);
const input = { email: 'a@x.pl', password: '12345678', displayName: 'Vlad' };

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});
afterAll(async () => {
  await pool.end();
});

describe('register user', () => {
  it('registerUser returns the public user without the password hash', async () => {
    const result = await registerUser(pool, input);
    expect(result).toEqual({
      id: expect.any(String),
      email: 'a@x.pl',
      displayName: 'Vlad',
      createdAt: expect.any(Date),
    });
  });

  it('registerUser stores a hash, not the password', async () => {
    await registerUser(pool, input);
    const r = await pool.query(
      'SELECT password_hash FROM users WHERE email = $1',
      [input.email],
    );
    const row = r.rows[0];
    if (row === undefined) {
      throw new Error('user row not found');
    }
    expect(row.password_hash).not.toBe(input.password);
    expect(row.password_hash.startsWith('$argon2id$')).toBe(true);
  });

  it('registerUser rejects a duplicate email in another case', async () => {
    await registerUser(pool, input);
    await expect(
      registerUser(pool, { ...input, email: 'A@X.PL' }),
    ).rejects.toBeInstanceOf(EmailTakenError);
  });
});
