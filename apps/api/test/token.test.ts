import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import {
  InvalidTokenError,
  signToken,
  verifyToken,
} from '../src/auth/token.js';

const secret = 'x'.repeat(32);
const otherSecret = 'y'.repeat(32);

function part(data: object): string {
  return Buffer.from(JSON.stringify(data)).toString('base64url');
}

describe('token', () => {
  it('verifies a token it signed', async () => {
    const token = await signToken('user-1', secret);

    const userId = await verifyToken(token, secret);

    expect(userId).toBe('user-1');
  });

  it('rejects a token signed with another secret', async () => {
    const token = await signToken('user-1', secret);

    await expect(verifyToken(token, otherSecret)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it('rejects an expired token', async () => {
    const token = await signToken('user-1', secret, -10);

    await expect(verifyToken(token, secret)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it('rejects a malformed token', async () => {
    await expect(verifyToken('not-a-token', secret)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it('rejects an unsigned token', async () => {
    const unsigned = `${part({ alg: 'none', typ: 'JWT' })}.${part({ sub: 'user-1' })}.`;

    await expect(verifyToken(unsigned, secret)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it('rejects a token with a forged payload', async () => {
    const token = await signToken('user-1', secret);
    const [header, , signature] = token.split('.');
    const forged = `${header}.${part({ sub: 'admin', exp: 9999999999 })}.${signature}`;

    await expect(verifyToken(forged, secret)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it('rejects a token without a subject', async () => {
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(secret));

    await expect(verifyToken(token, secret)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });
});
