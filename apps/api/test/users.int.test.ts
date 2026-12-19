import { afterAll, describe, expect, it, beforeEach } from 'vitest';
import {
  createUser,
  findUserByEmail,
  findUserById,
} from '../src/repositories/users.js';
import type { NewUser } from '../src/repositories/users.js';
import { createPool } from '../src/db/pool.js';

const url = process.env['TEST_DATABASE_URL'];
if (url === undefined) {
  throw new Error('TEST_DATABASE_URL is not set');
}

const pool = createPool(url);
const user: NewUser = {
  email: 'example@gmail.com',
  passwordHash: '12345',
  displayName: 'New user name',
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});
afterAll(async () => {
  await pool.end();
});

describe('create User', () => {
  it('createUser returns the stored user', async () => {
    const create = await createUser(pool, user);
    expect(create).toEqual({
      id: expect.any(String),
      email: 'example@gmail.com',
      passwordHash: '12345',
      displayName: 'New user name',
      createdAt: expect.any(Date),
    });
  });

  it('createUser rejects a duplicate email in another case', async () => {
    await createUser(pool, user);
    await expect(
      createUser(pool, { ...user, email: 'EXAMPLE@GMAIL.COM' }),
    ).rejects.toThrow('users_email_lower_idx');
  });
});

describe('find user by email', () => {
  it('findUserByEmail finds a created user', async () => {
    const create = await createUser(pool, user);
    const found = await findUserByEmail(pool, 'example@gmail.com');
    expect(found).toEqual(create);
  });

  it('findUserByEmail ignores letter case', async () => {
    const create = await createUser(pool, user);
    const found = await findUserByEmail(pool, 'EXAMPLE@GMAIL.COM');
    expect(found).toEqual(create);
  });

  it('findUserByEmail returns undefined for an unknown email', async () => {
    await createUser(pool, user);
    const found = await findUserByEmail(pool, 'nobody@x.pl');
    expect(found).toBeUndefined();
  });

  it('findUserByEmail is not fooled by SQL injection', async () => {
    await createUser(pool, user);
    const found = await findUserByEmail(pool, "x') OR ('1'='1");
    expect(found).toBeUndefined();
  });
});

describe('find user by id', () => {
  it('findUserById finds a created user', async () => {
    const create = await createUser(pool, user);
    const found = await findUserById(pool, create.id);
    expect(found).toEqual(create);
  });

  it('findUserById returns undefined for an unknown id', async () => {
    await createUser(pool, user);
    const found = await findUserById(
      pool,
      '00000000-0000-4000-8000-000000000000',
    );
    expect(found).toBeUndefined();
  });
});
