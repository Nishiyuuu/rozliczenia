import { SignJWT, jwtVerify } from 'jose';

const ALGORITHM = 'HS256';
export const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

export class InvalidTokenError extends Error {
  constructor() {
    super('Invalid token');
    this.name = 'InvalidTokenError';
  }
}

function toKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signToken(
  userId: string,
  secret: string,
  ttlSeconds: number = TOKEN_TTL_SECONDS,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(userId)
    .setIssuedAt(now)
    .setExpirationTime(now + ttlSeconds)
    .sign(toKey(secret));
}

export async function verifyToken(
  token: string,
  secret: string,
): Promise<string> {
  try {
    const { payload } = await jwtVerify(token, toKey(secret), {
      algorithms: [ALGORITHM],
    });
    if (typeof payload.sub !== 'string' || payload.sub === '') {
      throw new InvalidTokenError();
    }
    return payload.sub;
  } catch {
    throw new InvalidTokenError();
  }
}
