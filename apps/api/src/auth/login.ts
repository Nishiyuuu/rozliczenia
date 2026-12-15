import type { Pool } from 'pg';
import type { PublicUser } from './register.js';
import { findUserByEmail } from '../repositories/users.js';
import { verifyPassword } from './password.js';

export async function loginUser(
  db: Pool,
  email: string,
  password: string,
): Promise<PublicUser> {
  const user = await findUserByEmail(db, email);
  if (!user) {
    throw new InvalidCredentialsError();
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw new InvalidCredentialsError();
  }

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
  };
}
export class InvalidCredentialsError extends Error {}
