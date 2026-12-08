import { describe, expect, it } from 'vitest';
import { add } from '../src/add.js';

describe('add', () => {
  it('add number 2, 3', () => {
    expect(add(2, 3)).toBe(5);
  });

  it('add number -1, 1', () => {
    expect(add(-1, 1)).toBe(0);
  });
  it('add number 0, 0', () => {
    expect(add(0, 0)).toBe(0);
  });
});
