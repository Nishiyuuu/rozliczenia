import { createHmac, timingSafeEqual } from 'node:crypto';

// The token is derived from the user id with a server secret. Nobody can
// compute it without the secret, and it is bound to one user, so a token
// of another user (or a guessed value) is rejected.
export function createCsrfToken(userId: string, secret: string): string {
  return createHmac('sha256', secret).update(`csrf:${userId}`).digest('hex');
}

export function isValidCsrfToken(
  candidate: string | undefined,
  userId: string,
  secret: string,
): boolean {
  if (candidate === undefined) {
    return false;
  }
  const expected = Buffer.from(createCsrfToken(userId, secret));
  const actual = Buffer.from(candidate);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
