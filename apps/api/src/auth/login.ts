import type { Pool } from 'pg';
import { toPublicUser, type PublicUser } from './public-user.js';
import { findUserByEmail } from '../repositories/users.js';
import { hashPassword, verifyPassword } from './password.js';

let defaultHash: string | undefined;
async function getDummyHash(): Promise<string> {
  defaultHash ??= await hashPassword('not-a-really-password');
  return defaultHash;
}

export async function loginUser(
  db: Pool,
  email: string,
  password: string,
): Promise<PublicUser> {
  const user = await findUserByEmail(db, email);
  if (!user) {
    await verifyPassword(password, await getDummyHash());
    throw new InvalidCredentialsError();
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw new InvalidCredentialsError();
  }

  return toPublicUser(user);
}
export class InvalidCredentialsError extends Error {}
