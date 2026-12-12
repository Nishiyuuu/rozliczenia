import { describe, expect, it } from 'vitest';
import { settle } from '../src/domain/settle.js';
import type { Balance, Transfer } from '../src/domain/types.js';

function applyTransfers(balances: Balance[], transfers: Transfer[]): Balance[] {
  const result = new Map(balances.map((b) => [b.memberId, b.amount] as const));
  for (const t of transfers) {
    result.set(t.from, (result.get(t.from) ?? 0) + t.amount);
    result.set(t.to, (result.get(t.to) ?? 0) - t.amount);
  }
  return [...result.entries()].map(([memberId, amount]) => ({
    memberId,
    amount,
  }));
}

describe('settle', () => {
  it.each([
    {
      name: 'returns no transfers for an empty list',
      balances: [],
      expected: [],
    },
    {
      name: 'returns no transfers when everybody is at zero',
      balances: [
        { memberId: 'a', amount: 0 },
        { memberId: 'b', amount: 0 },
      ],
      expected: [],
    },
    {
      name: 'one debtor pays one creditor',
      balances: [
        { memberId: 'a', amount: 5000 },
        { memberId: 'b', amount: -5000 },
      ],
      expected: [{ from: 'b', to: 'a', amount: 5000 }],
    },
    {
      name: 'two debtors pay one creditor',
      balances: [
        { memberId: 'a', amount: 6000 },
        { memberId: 'b', amount: -3000 },
        { memberId: 'c', amount: -3000 },
      ],
      expected: [
        { from: 'b', to: 'a', amount: 3000 },
        { from: 'c', to: 'a', amount: 3000 },
      ],
    },
    {
      name: 'one debtor pays two creditors, ties go by id',
      balances: [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: 3000 },
        { memberId: 'c', amount: -6000 },
      ],
      expected: [
        { from: 'c', to: 'a', amount: 3000 },
        { from: 'c', to: 'b', amount: 3000 },
      ],
    },
    {
      name: 'the bigger creditor is paid first',
      balances: [
        { memberId: 'a', amount: -5000 },
        { memberId: 'b', amount: 2000 },
        { memberId: 'c', amount: 3000 },
      ],
      expected: [
        { from: 'a', to: 'c', amount: 3000 },
        { from: 'a', to: 'b', amount: 2000 },
      ],
    },
    {
      name: 'a debt is split between two creditors',
      balances: [
        { memberId: 'a', amount: 1000 },
        { memberId: 'b', amount: 2000 },
        { memberId: 'c', amount: -1500 },
        { memberId: 'd', amount: -1500 },
      ],
      expected: [
        { from: 'c', to: 'b', amount: 1500 },
        { from: 'd', to: 'b', amount: 500 },
        { from: 'd', to: 'a', amount: 1000 },
      ],
    },
  ])('$name', ({ balances, expected }) => {
    expect(settle(balances)).toEqual(expected);
  });

  const mixed: Balance[] = [
    { memberId: 'a', amount: 1000 },
    { memberId: 'b', amount: 2000 },
    { memberId: 'c', amount: -1500 },
    { memberId: 'd', amount: -1500 },
  ];

  it('does not depend on the order of the balances', () => {
    expect(settle([...mixed].reverse())).toEqual(settle(mixed));
  });

  it('needs at most one transfer less than there are members', () => {
    expect(settle(mixed).length).toBeLessThanOrEqual(mixed.length - 1);
  });

  it('leaves everybody at zero after the transfers', () => {
    const after = applyTransfers(mixed, settle(mixed));

    expect(after.every((b) => b.amount === 0)).toBe(true);
  });

  it('throws when the balances do not add up to zero', () => {
    expect(() =>
      settle([
        { memberId: 'a', amount: 5000 },
        { memberId: 'b', amount: -4900 },
      ]),
    ).toThrow('add up to 100');
  });

  it('throws for a fractional balance', () => {
    expect(() =>
      settle([
        { memberId: 'a', amount: 500.5 },
        { memberId: 'b', amount: -500.5 },
      ]),
    ).toThrow('Not an integer');
  });

  it('throws for duplicate member ids', () => {
    expect(() =>
      settle([
        { memberId: 'a', amount: 500 },
        { memberId: 'a', amount: -500 },
      ]),
    ).toThrow('Duplicate');
  });
});
