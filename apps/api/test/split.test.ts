import { describe, expect, it } from 'vitest';
import {
  splitEqual,
  splitByShares,
  splitExact,
  splitByPercent,
} from '../src/domain/split.js';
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

describe('Split exact', () => {
  it.each([
    {
      total: 10000,
      amounts: [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: 7000 },
      ],
      expected: [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: 7000 },
      ],
    },
    {
      total: 10000,
      amounts: [
        { memberId: 'b', amount: 7000 },
        { memberId: 'a', amount: 3000 },
      ],
      expected: [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: 7000 },
      ],
    },
    {
      total: 500,
      amounts: [{ memberId: 'a', amount: 500 }],
      expected: [{ memberId: 'a', amount: 500 }],
    },
    {
      total: 1000,
      amounts: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 1000 },
      ],
      expected: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 1000 },
      ],
    },
    {
      total: 0,
      amounts: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 0 },
      ],
      expected: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 0 },
      ],
    },
  ])('Split $total by exact', ({ total, amounts, expected }) => {
    expect(splitExact(total, amounts)).toEqual(expected);
  });

  it('throws when the amounts add up to less than the total', () => {
    expect(() =>
      splitExact(10000, [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: 6999 },
      ]),
    ).toThrow('add up to 9999');
  });
  it('throws when the amounts add up to more than the total', () => {
    expect(() =>
      splitExact(10000, [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: 7001 },
      ]),
    ).toThrow('add up to 10001');
  });
  it('throws for an empty list', () => {
    expect(() => splitExact(1000, [])).toThrow('No member');
  });
  it('throws for duplicate member ids', () => {
    expect(() =>
      splitExact(10000, [
        { memberId: 'a', amount: 3000 },
        { memberId: 'a', amount: 7000 },
      ]),
    ).toThrow('Duplicate');
  });
  it('throws for a negative amount even if the sum matches', () => {
    expect(() =>
      splitExact(1000, [
        { memberId: 'a', amount: -100 },
        { memberId: 'b', amount: 1100 },
      ]),
    ).toThrow('non-negative integers');
  });
  it('throws for a fractional amount', () => {
    expect(() =>
      splitExact(1000, [
        { memberId: 'a', amount: 500.5 },
        { memberId: 'b', amount: 499.5 },
      ]),
    ).toThrow('non-negative integers');
  });
  it('throws for a negative total', () => {
    expect(() =>
      splitExact(-10000, [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: 7000 },
      ]),
    ).toThrow('must not be negative');
  });
  it('throws for a fractional total', () => {
    expect(() =>
      splitExact(1000.5, [
        { memberId: 'a', amount: 500 },
        { memberId: 'b', amount: 500.5 },
      ]),
    ).toThrow('Not an integer');
  });

  it('does not change the input array', () => {
    const input = [
      { memberId: 'b', amount: 3000 },
      { memberId: 'a', amount: 7000 },
    ];
    splitExact(10000, input);
    expect(input[0]?.memberId).toBe('b');
  });
});

describe('Split by percent', () => {
  it.each([
    {
      total: 10000,
      percents: [
        { memberId: 'a', basisPoints: 5000 },
        { memberId: 'b', basisPoints: 5000 },
      ],
      expected: [
        { memberId: 'a', amount: 5000 },
        { memberId: 'b', amount: 5000 },
      ],
    },
    {
      total: 10000,
      percents: [
        { memberId: 'a', basisPoints: 3333 },
        { memberId: 'b', basisPoints: 3333 },
        { memberId: 'c', basisPoints: 3334 },
      ],
      expected: [
        { memberId: 'a', amount: 3333 },
        { memberId: 'b', amount: 3333 },
        { memberId: 'c', amount: 3334 },
      ],
    },
    {
      total: 1000,
      percents: [
        { memberId: 'a', basisPoints: 3333 },
        { memberId: 'b', basisPoints: 3333 },
        { memberId: 'c', basisPoints: 3334 },
      ],
      expected: [
        { memberId: 'a', amount: 333 },
        { memberId: 'b', amount: 333 },
        { memberId: 'c', amount: 334 },
      ],
    },
    {
      total: 1,
      percents: [
        { memberId: 'a', basisPoints: 5000 },
        { memberId: 'b', basisPoints: 5000 },
      ],
      expected: [
        { memberId: 'a', amount: 1 },
        { memberId: 'b', amount: 0 },
      ],
    },
    {
      total: 10000,
      percents: [
        { memberId: 'c', basisPoints: 3334 },
        { memberId: 'a', basisPoints: 3333 },
        { memberId: 'b', basisPoints: 3333 },
      ],
      expected: [
        { memberId: 'a', amount: 3333 },
        { memberId: 'b', amount: 3333 },
        { memberId: 'c', amount: 3334 },
      ],
    },
    {
      total: 0,
      percents: [
        { memberId: 'a', basisPoints: 5000 },
        { memberId: 'b', basisPoints: 5000 },
      ],
      expected: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 0 },
      ],
    },
  ])('Split $total by percent', ({ total, percents, expected }) => {
    expect(splitByPercent(total, percents)).toEqual(expected);
  });

  it('throws when the percentages add up to less than 100%', () => {
    expect(() =>
      splitByPercent(10000, [
        { memberId: 'a', basisPoints: 3333 },
        { memberId: 'b', basisPoints: 6666 },
      ]),
    ).toThrow('add up to 9999');
  });
  it('throws when the percentages add up to more than 100%', () => {
    expect(() =>
      splitByPercent(10000, [
        { memberId: 'a', basisPoints: 5000 },
        { memberId: 'b', basisPoints: 5001 },
      ]),
    ).toThrow('add up to 10001');
  });
  it('throws for a zero percentage', () => {
    expect(() =>
      splitByPercent(10000, [
        { memberId: 'a', basisPoints: 0 },
        { memberId: 'b', basisPoints: 10000 },
      ]),
    ).toThrow('positive integer');
  });
  it('throws for a fractional percentage', () => {
    expect(() =>
      splitByPercent(10000, [
        { memberId: 'a', basisPoints: 3333.5 },
        { memberId: 'b', basisPoints: 6666.5 },
      ]),
    ).toThrow('positive integer');
  });
  it('throws for duplicate member ids', () => {
    expect(() =>
      splitByPercent(10000, [
        { memberId: 'a', basisPoints: 5000 },
        { memberId: 'a', basisPoints: 5000 },
      ]),
    ).toThrow('No member');
  });
  it('throws for a negative total', () => {
    expect(() =>
      splitByPercent(-10000, [
        { memberId: 'a', basisPoints: 5000 },
        { memberId: 'b', basisPoints: 5000 },
      ]),
    ).toThrow('must not be negative');
  });

  it('keeps the total: no grosz is lost or added', () => {
    const shares = splitByPercent(12345, [
      { memberId: 'a', basisPoints: 2500 },
      { memberId: 'b', basisPoints: 2500 },
      { memberId: 'c', basisPoints: 5000 },
    ]);
    const total = sumShares(shares);
    expect(total).toBe(12345);
  });
});
