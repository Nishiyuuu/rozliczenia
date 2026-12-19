import type { Pool } from 'pg';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  createdAt: Date;
}

export interface NewUser {
  email: string;
  passwordHash: string;
  displayName: string;
}

export async function createUser(db: Pool, input: NewUser): Promise<User> {
  const result = await db.query<User>(
    `INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id, email, password_hash AS "passwordHash", display_name AS "displayName", created_at AS "createdAt"`,
    [input.email, input.passwordHash, input.displayName],
  );
  const row = result.rows[0];
  if (row === undefined) {
    throw new Error('Insert returned no row');
  }
  return row;
}

export async function findUserByEmail(
  db: Pool,
  email: string,
): Promise<User | undefined> {
  const result = await db.query<User>(
    `SELECT id, email, password_hash AS "passwordHash", display_name AS "displayName", created_at AS "createdAt" FROM users WHERE lower(email) = lower($1)`,
    [email],
  );
  return result.rows[0];
}

export async function findUserById(
  db: Pool,
  id: string,
): Promise<User | undefined> {
  const result = await db.query<User>(
    `SELECT id, email, password_hash AS "passwordHash", display_name AS "displayName", created_at AS "createdAt" FROM users WHERE id = $1`,
    [id],
  );
  return result.rows[0];
}
