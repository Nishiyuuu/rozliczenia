import { describe, it, expect } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('Load Config', () => {
  it('returns the host when it is set', () => {
    const host = 'postgresql://user@localhost:5432/db';
    const jwt = 'x'.repeat(32);
    expect(loadConfig({ DATABASE_URL: host, JWT_SECRET: jwt })).toEqual({
      databaseUrl: host,
      jwtSecret: jwt,
    });
  });
  it('throws when databaseUrl is missing', () => {
    expect(() => loadConfig({})).toThrow('DATABASE_URL is not set');
  });
  it('throws when databaseUrl is blank', () => {
    expect(() => loadConfig({ DATABASE_URL: ' ' })).toThrow(
      'DATABASE_URL is not set',
    );
  });

  it('returns the jwt secret', () => {
    const host = 'postgresql://user@localhost:5432/db';
    const jwt = 'x'.repeat(32);
    const config = loadConfig({ DATABASE_URL: host, JWT_SECRET: jwt });
    expect(config.jwtSecret).toBe(jwt);
  });

  it('throws when JWT_SECRET is missing', () => {
    const host = 'postgresql://user@localhost:5432/db';
    expect(() => loadConfig({ DATABASE_URL: host })).toThrow(
      'JWT_SECRET is not set',
    );
  });

  it('throws when JWT_SECRET is shorter than 32 characters', () => {
    const host = 'postgresql://user@localhost:5432/db';
    expect(() =>
      loadConfig({ DATABASE_URL: host, JWT_SECRET: 'x'.repeat(31) }),
    ).toThrow('JWT_SECRET must be at least 32 characters');
  });
});
