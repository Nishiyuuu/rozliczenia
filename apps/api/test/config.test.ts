import { describe, it, expect } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('Load Config', () => {
  it('returns the host when it is set', () => {
    const host = 'postgresql://user@localhost:5432/db';
    expect(loadConfig({ DATABASE_URL: host })).toEqual({ databaseUrl: host });
  });
  it('throws when databaseUrl is missing', () => {
    expect(() => loadConfig({})).toThrow('DATABASE_URL is not set');
  });
  it('throws when databaseUrl is blank', () => {
    expect(() => loadConfig({ DATABASE_URL: ' ' })).toThrow(
      'DATABASE_URL is not set',
    );
  });
});
