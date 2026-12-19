import { describe, expect, it } from 'vitest';
import { createCsrfToken, isValidCsrfToken } from '../src/auth/csrf.js';

const secret = 'x'.repeat(32);
const otherSecret = 'y'.repeat(32);

describe('csrf token', () => {
  it('is the same for the same user and secret', () => {
    expect(createCsrfToken('user-1', secret)).toBe(
      createCsrfToken('user-1', secret),
    );
  });

  it('differs between users and between secrets', () => {
    const token = createCsrfToken('user-1', secret);

    expect(createCsrfToken('user-2', secret)).not.toBe(token);
    expect(createCsrfToken('user-1', otherSecret)).not.toBe(token);
  });

  it('accepts the token of the same user', () => {
    const token = createCsrfToken('user-1', secret);

    expect(isValidCsrfToken(token, 'user-1', secret)).toBe(true);
  });

  it('rejects the token of another user', () => {
    const token = createCsrfToken('user-2', secret);

    expect(isValidCsrfToken(token, 'user-1', secret)).toBe(false);
  });

  it('rejects a missing, empty, short or altered token', () => {
    const token = createCsrfToken('user-1', secret);
    const altered = `${token.slice(0, -1)}${token.endsWith('0') ? '1' : '0'}`;

    expect(isValidCsrfToken(undefined, 'user-1', secret)).toBe(false);
    expect(isValidCsrfToken('', 'user-1', secret)).toBe(false);
    expect(isValidCsrfToken(token.slice(0, 10), 'user-1', secret)).toBe(false);
    expect(isValidCsrfToken(altered, 'user-1', secret)).toBe(false);
  });
});
