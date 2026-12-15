export interface Config {
  databaseUrl: string;
  jwtSecret: string;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const databaseUrl = env['DATABASE_URL'];
  if (databaseUrl === undefined || databaseUrl.trim() === '') {
    throw new Error('DATABASE_URL is not set');
  }
  const jwtSecret = env['JWT_SECRET'];
  if (jwtSecret === undefined || jwtSecret.trim() === '') {
    throw new Error('JWT_SECRET is not set');
  }
  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters');
  }
  return { databaseUrl, jwtSecret };
}
