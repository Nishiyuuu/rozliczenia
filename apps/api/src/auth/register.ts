import type { Pool } from 'pg';
import type { RegisterInput } from './schemas.js';
import { createUser } from '../repositories/users.js';
import { toPublicUser, type PublicUser } from './public-user.js';
import { hashPassword } from './password.js';
import { DatabaseError } from 'pg';

export class EmailTakenError extends Error {
  constructor() {
    super('Email is already registered');
    this.name = 'EmailTakenError';
  }
}

export async function registerUser(
  db: Pool,
  input: RegisterInput,
): Promise<PublicUser> {
  const passwordHash = await hashPassword(input.password);
  try {
    const user = await createUser(db, {
      email: input.email,
      passwordHash: passwordHash,
      displayName: input.displayName,
    });
    return toPublicUser(user);
  } catch (error) {
    if (error instanceof DatabaseError && error.code === '23505') {
      throw new EmailTakenError();
    }
    throw error;
  }
}
