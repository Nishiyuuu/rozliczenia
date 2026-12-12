import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { calculateBalances } from '../src/domain/balances.js';
import { settle } from '../src/domain/settle.js';
import { splitEqual } from '../src/domain/split.js';
import type { Expense, Transfer } from '../src/domain/types.js';

const memberArb = fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f');

const expenseArb: fc.Arbitrary<Expense> = fc
  .record({
    paidBy: memberArb,
    total: fc.integer({ min: 0, max: 10_000_000 }),
    ids: fc.uniqueArray(memberArb, { minLength: 1, maxLength: 6 }),
  })
  .map(({ paidBy, total, ids }) => ({
    paidBy,
    total,
    shares: splitEqual(total, ids),
  }));

const expensesArb = fc.array(expenseArb, { maxLength: 12 });

function toExpense(transfer: Transfer): Expense {
  return {
    paidBy: transfer.from,
    total: transfer.amount,
    shares: [{ memberId: transfer.to, amount: transfer.amount }],
  };
}

describe('calculateBalances properties', () => {
  it('all balances add up to zero', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const balances = calculateBalances(expenses);
        const sum = balances.reduce((total, b) => total + b.amount, 0);
        expect(sum).toBe(0);
      }),
    );
  });

  it('does not depend on the order of the expenses', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const reversed = [...expenses].reverse();
        expect(calculateBalances(reversed)).toEqual(
          calculateBalances(expenses),
        );
      }),
    );
  });

  it('lists every member exactly once', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const ids = calculateBalances(expenses).map((b) => b.memberId);
        expect(new Set(ids).size).toBe(ids.length);
      }),
    );
  });
});

describe('settle properties', () => {
  it('the transfers bring every balance to zero', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const transfers = settle(calculateBalances(expenses));
        const after = calculateBalances([
          ...expenses,
          ...transfers.map(toExpense),
        ]);
        for (const balance of after) {
          expect(balance.amount).toBe(0);
        }
      }),
    );
  });

  it('needs at most one transfer less than the members with a debt or a credit', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const balances = calculateBalances(expenses);
        const active = balances.filter((b) => b.amount !== 0).length;
        const transfers = settle(balances);
        expect(transfers.length).toBeLessThanOrEqual(Math.max(0, active - 1));
      }),
    );
  });

  it('every transfer is a positive whole amount between two different members', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        for (const t of settle(calculateBalances(expenses))) {
          expect(Number.isInteger(t.amount)).toBe(true);
          expect(t.amount).toBeGreaterThan(0);
          expect(t.from).not.toBe(t.to);
        }
      }),
    );
  });

  it('nobody both sends and receives money', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const transfers = settle(calculateBalances(expenses));
        const senders = new Set(transfers.map((t) => t.from));
        for (const t of transfers) {
          expect(senders.has(t.to)).toBe(false);
        }
      }),
    );
  });

  it('moves exactly the amount the creditors are owed', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const balances = calculateBalances(expenses);
        const owed = balances
          .filter((b) => b.amount > 0)
          .reduce((total, b) => total + b.amount, 0);
        const moved = settle(balances).reduce(
          (total, t) => total + t.amount,
          0,
        );
        expect(moved).toBe(owed);
      }),
    );
  });

  it('does not depend on the order of the balances', () => {
    fc.assert(
      fc.property(expensesArb, (expenses) => {
        const balances = calculateBalances(expenses);
        expect(settle([...balances].reverse())).toEqual(settle(balances));
      }),
    );
  });
});
