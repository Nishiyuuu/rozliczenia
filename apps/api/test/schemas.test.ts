import { describe, it, expect } from 'vitest';
import { registerSchema } from '../src/auth/schemas.js';

const valid = {
  email: 'a@x.pl',
  password: '12345678',
  displayName: 'Vlad',
};
describe('register schema', () => {
  it('accepts valid data and trims email and name', () => {
    const result = registerSchema.safeParse({
      email: '  a@x.pl  ',
      password: '12345678',
      displayName: '  Vlad  ',
    });
    expect(result).toEqual({
      success: true,
      data: {
        email: 'a@x.pl',
        password: '12345678',
        displayName: 'Vlad',
      },
    });
  });
  it('rejects an invalid email', () => {
    const result = registerSchema.safeParse({
      ...valid,
      email: 'not-an-email',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a password shorter than 8 characters', () => {
    const result = registerSchema.safeParse({ ...valid, password: '1234567' });
    expect(result.success).toBe(false);
  });

  it('rejects a password longer than 128 characters', () => {
    const result = registerSchema.safeParse({
      ...valid,
      password: 'a'.repeat(129),
    });
    expect(result.success).toBe(false);
  });

  it('rejects a blank display name', () => {
    const result = registerSchema.safeParse({ ...valid, displayName: '   ' });
    expect(result.success).toBe(false);
  });

  it('rejects missing fields', () => {
    const result = registerSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('drops unknown fields', () => {
    const result = registerSchema.safeParse({ ...valid, role: 'owner' });
    expect(result).toEqual({ success: true, data: valid });
  });
});
