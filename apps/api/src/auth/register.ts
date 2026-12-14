import type { Pool } from 'pg';
import type { RegisterInput } from './schemas.js';
import { createUser, type User } from '../repositories/users.js';
import { hashPassword } from './password.js';
import { DatabaseError } from 'pg';

export class EmailTakenError extends Error {
  constructor() {
    super('Email is already registered');
    this.name = 'EmailTakenError';
  }
}
export type PublicUser = Omit<User, 'passwordHash'>;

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
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
    };
  } catch (error) {
    if (error instanceof DatabaseError && error.code === '23505') {
      throw new EmailTakenError();
    }
    throw error;
  }
}
