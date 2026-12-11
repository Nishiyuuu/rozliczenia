import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { splitEqual, splitByShares } from '../src/domain/split.js';
import { sumShares } from '../src/domain/shares.js';

const totalArb = fc.integer({ min: 0, max: 100_000_000 });
const idsArb = fc.uniqueArray(fc.string({ minLength: 1, maxLength: 5 }), {
  minLength: 1,
  maxLength: 20,
});
const weightsArb = fc.uniqueArray(
  fc.record({
    memberId: fc.string({ minLength: 1, maxLength: 5 }),
    weight: fc.integer({ min: 1, max: 100 }),
  }),
  { selector: (w) => w.memberId, minLength: 1, maxLength: 20 },
);

describe('splitEqual properties', () => {
  it('shares add up to the total', () => {
    fc.assert(
      fc.property(totalArb, idsArb, (total, ids) => {
        const shares = splitEqual(total, ids);
        expect(sumShares(shares)).toBe(total);
      }),
    );
  });

  it('every share is a non-negative integer', () => {
    fc.assert(
      fc.property(totalArb, idsArb, (total, ids) => {
        for (const share of splitEqual(total, ids)) {
          expect(Number.isInteger(share.amount)).toBe(true);
          expect(share.amount).toBeGreaterThanOrEqual(0);
        }
      }),
    );
  });

  it('the biggest and the smallest share differ by at most 1 grosz', () => {
    fc.assert(
      fc.property(totalArb, idsArb, (total, ids) => {
        const amounts = splitEqual(total, ids).map((s) => s.amount);
        expect(Math.max(...amounts) - Math.min(...amounts)).toBeLessThanOrEqual(
          1,
        );
      }),
    );
  });

  it('does not depend on the order of the ids', () => {
    fc.assert(
      fc.property(totalArb, idsArb, (total, ids) => {
        const reversed = [...ids].reverse();
        expect(splitEqual(total, reversed)).toEqual(splitEqual(total, ids));
      }),
    );
  });
});

describe('splitByShares properties', () => {
  it('shares add up to the total', () => {
    fc.assert(
      fc.property(totalArb, weightsArb, (total, weights) => {
        const shares = splitByShares(total, weights);
        expect(sumShares(shares)).toBe(total);
      }),
    );
  });

  it('every share is within 1 grosz of the exact proportion', () => {
    fc.assert(
      fc.property(totalArb, weightsArb, (total, weights) => {
        const totalWeight = weights.reduce((sum, w) => sum + w.weight, 0);
        const shares = splitByShares(total, weights);
        for (const w of weights) {
          const share = shares.find((s) => s.memberId === w.memberId);
          const exact = (total * w.weight) / totalWeight;
          expect(share).toBeDefined();
          expect(Math.abs((share?.amount ?? 0) - exact)).toBeLessThan(1);
        }
      }),
    );
  });

  it('does not depend on the order of the weights', () => {
    fc.assert(
      fc.property(totalArb, weightsArb, (total, weights) => {
        const reversed = [...weights].reverse();
        expect(splitByShares(total, reversed)).toEqual(
          splitByShares(total, weights),
        );
      }),
    );
  });
});
