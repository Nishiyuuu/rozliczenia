import { describe, expect, it } from 'vitest';
import { sumShares, describeSplit } from '../src/domain/shares.js';

describe('Sum shares', () => {
  it('returns 0 for an empty list', () => {
    expect(sumShares([])).toBe(0);
  });
  it('returns the amount of a single share', () => {
    expect(sumShares([{ memberId: 'a', amount: 5000 }])).toBe(5000);
  });
  it('adds up all shares', () => {
    const shares = [
      { memberId: 'a', amount: 3334 },
      { memberId: 'b', amount: 3333 },
      { memberId: 'b', amount: 3333 },
    ];

    expect(sumShares(shares)).toBe(10000);
  });
});

describe('Describe Split', () => {
  it.each([
    { type: 'equal', expected: 'Split equally' },
    { type: 'shares', expected: 'Split by shares' },
    { type: 'exact', expected: 'Split by exact amounts' },
    { type: 'percent', expected: 'Split by percentages' },
  ] as const)('describes $type', ({ type, expected }) => {
    expect(describeSplit(type)).toBe(expected);
  });
});
