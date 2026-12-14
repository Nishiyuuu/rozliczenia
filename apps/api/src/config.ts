export interface Config {
  databaseUrl: string;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const databaseUrl = env['DATABASE_URL'];
  if (databaseUrl === undefined || databaseUrl.trim() === '') {
    throw new Error('DATABASE_URL is not set');
  }
  return { databaseUrl };
}
