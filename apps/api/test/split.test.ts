import { describe, expect, it } from 'vitest';
import { splitEqual, splitByShares } from '../src/domain/split.js';
import { sumShares } from '../src/domain/shares.js';

describe('Split Equal', () => {
  it.each([
    {
      total: 10000,
      ids: ['a', 'b', 'c'],
      expected: [
        { memberId: 'a', amount: 3334 },
        { memberId: 'b', amount: 3333 },
        { memberId: 'c', amount: 3333 },
      ],
    },
    {
      total: 10000,
      ids: ['c', 'a', 'b'],
      expected: [
        { memberId: 'a', amount: 3334 },
        { memberId: 'b', amount: 3333 },
        { memberId: 'c', amount: 3333 },
      ],
    },
    {
      total: 100,
      ids: ['a', 'b'],
      expected: [
        { memberId: 'a', amount: 50 },
        { memberId: 'b', amount: 50 },
      ],
    },
    {
      total: 1,
      ids: ['a', 'b', 'c'],
      expected: [
        { memberId: 'a', amount: 1 },
        { memberId: 'b', amount: 0 },
        { memberId: 'c', amount: 0 },
      ],
    },
    {
      total: 0,
      ids: ['a', 'b'],
      expected: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 0 },
      ],
    },
    {
      total: 500,
      ids: ['a'],
      expected: [{ memberId: 'a', amount: 500 }],
    },
  ])('splits $total between $ids', ({ total, ids, expected }) => {
    expect(splitEqual(total, ids)).toEqual(expected);
  });
  it('throws for an empty member list', () => {
    expect(() => splitEqual(5000, [])).toThrow();
  });
  it('throws for duplicate member ids', () => {
    expect(() => splitEqual(2000, ['a', 'a'])).toThrow();
  });
  it('throws for a negative total', () => {
    expect(() => splitEqual(-100, ['a', 'b', 'c'])).toThrow();
  });
  it('throws for a fractional total', () => {
    expect(() => splitEqual(12.5, ['a', 'b', 'c'])).toThrow();
  });
  it('keeps the total: no grosz is lost or added', () => {
    const shares = splitEqual(1001, ['a', 'b', 'c', 'd']);
    const total = sumShares(shares);
    expect(total).toBe(1001);
  });
});

describe('Split by shares', () => {
  it.each([
    {
      total: 10000,
      weights: [
        { memberId: 'a', weight: 1 },
        { memberId: 'b', weight: 1 },
        { memberId: 'c', weight: 1 },
      ],
      expected: [
        { memberId: 'a', amount: 3334 },
        { memberId: 'b', amount: 3333 },
        { memberId: 'c', amount: 3333 },
      ],
    },
    {
      total: 10000,
      weights: [
        { memberId: 'a', weight: 2 },
        { memberId: 'b', weight: 1 },
      ],
      expected: [
        { memberId: 'a', amount: 6667 },
        { memberId: 'b', amount: 3333 },
      ],
    },
    {
      total: 100,
      weights: [
        { memberId: 'a', weight: 3 },
        { memberId: 'b', weight: 1 },
      ],
      expected: [
        { memberId: 'a', amount: 75 },
        { memberId: 'b', amount: 25 },
      ],
    },
    {
      total: 1,
      weights: [
        { memberId: 'a', weight: 1 },
        { memberId: 'b', weight: 2 },
      ],
      expected: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 1 },
      ],
    },
    {
      total: 10,
      weights: [
        { memberId: 'c', weight: 1 },
        { memberId: 'a', weight: 1 },
        { memberId: 'b', weight: 1 },
      ],
      expected: [
        { memberId: 'a', amount: 4 },
        { memberId: 'b', amount: 3 },
        { memberId: 'c', amount: 3 },
      ],
    },
    {
      total: 0,
      weights: [
        { memberId: 'a', weight: 1 },
        { memberId: 'b', weight: 2 },
      ],
      expected: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 0 },
      ],
    },
  ])('splits $total by weights', ({ total, weights, expected }) => {
    expect(splitByShares(total, weights)).toEqual(expected);
  });

  it('throws for an empty weight list', () => {
    expect(() => {
      splitByShares(1000, []);
    }).toThrow();
  });
  it('throws for duplicate member ids', () => {
    expect(() => {
      splitByShares(1000, [
        { memberId: 'a', weight: 1 },
        { memberId: 'a', weight: 1 },
      ]);
    }).toThrow();
  });
  it('throws for a zero weight', () => {
    expect(() => {
      splitByShares(1000, [{ memberId: 'a', weight: 0 }]);
    }).toThrow();
  });
  it('throws for a negative weight', () => {
    expect(() => {
      splitByShares(1000, [{ memberId: 'a', weight: -1 }]);
    }).toThrow();
  });
  it('throws for a fractional weight', () => {
    expect(() => {
      splitByShares(1000, [{ memberId: 'a', weight: 1.5 }]);
    }).toThrow();
  });
  it('throws for a negative total', () => {
    expect(() => {
      splitByShares(-1000, [{ memberId: 'a', weight: 1 }]);
    }).toThrow();
  });
  it('throws for a fractional total', () => {
    expect(() => {
      splitByShares(12.5, [{ memberId: 'a', weight: 1 }]);
    }).toThrow();
  });
  it('keeps the total: no grosz is lost or added', () => {
    const shares = splitByShares(1001, [
      { memberId: 'a', weight: 3 },
      { memberId: 'b', weight: 2 },
      { memberId: 'c', weight: 2 },
    ]);
    const total = sumShares(shares);
    expect(total).toBe(1001);
  });
});

it('keeps the total: no grosz is lost or added', () => {
  const shares = splitEqual(1001, ['a', 'b', 'c', 'd']);
  const total = sumShares(shares);
  expect(total).toBe(1001);
});
