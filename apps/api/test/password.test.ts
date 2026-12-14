import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '../src/auth/password.js';

describe('hash Password', () => {
  it('hashPassword does not return the password itself', async () => {
    const hash = await hashPassword('password');

    expect(hash).not.toBe('password');
    expect(hash.startsWith('$argon2id$')).toBe(true);
  });

  it('hashPassword returns a different hash each time', async () => {
    const firstHash = await hashPassword('password');
    const secondHash = await hashPassword('password');
    expect(firstHash).not.toBe(secondHash);
  });
});

describe('verify password', () => {
  it('verifyPassword accepts the right password', async () => {
    const hash = await hashPassword('password');
    const ok = await verifyPassword('password', hash);
    expect(ok).toBe(true);
  });

  it('verifyPassword rejects a wrong password', async () => {
    const hash = await hashPassword('password');
    const ok = await verifyPassword('password1', hash);
    expect(ok).toBe(false);
  });

  it('verifyPassword returns false for a broken hash', async () => {
    const ok = await verifyPassword('password', 'not-a-hash');
    expect(ok).toBe(false);
  });
});
