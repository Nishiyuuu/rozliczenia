import { describe, expect, it } from 'vitest';
import { calculateBalances } from '../src/domain/balances.js';

describe('calculateBalances', () => {
  it.each([
    {
      name: 'returns an empty list when there are no expenses',
      expenses: [],
      expected: [],
    },
    {
      name: 'a pays and splits equally with b',
      expenses: [
        {
          paidBy: 'a',
          total: 10000,
          shares: [
            { memberId: 'a', amount: 5000 },
            { memberId: 'b', amount: 5000 },
          ],
        },
      ],
      expected: [
        { memberId: 'a', amount: 5000 },
        { memberId: 'b', amount: -5000 },
      ],
    },
    {
      name: 'a pays for three people',
      expenses: [
        {
          paidBy: 'a',
          total: 9000,
          shares: [
            { memberId: 'a', amount: 3000 },
            { memberId: 'b', amount: 3000 },
            { memberId: 'c', amount: 3000 },
          ],
        },
      ],
      expected: [
        { memberId: 'a', amount: 6000 },
        { memberId: 'b', amount: -3000 },
        { memberId: 'c', amount: -3000 },
      ],
    },
    {
      name: 'adds up two expenses',
      expenses: [
        {
          paidBy: 'a',
          total: 10000,
          shares: [
            { memberId: 'a', amount: 5000 },
            { memberId: 'b', amount: 5000 },
          ],
        },
        {
          paidBy: 'b',
          total: 4000,
          shares: [
            { memberId: 'a', amount: 2000 },
            { memberId: 'b', amount: 2000 },
          ],
        },
      ],
      expected: [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: -3000 },
      ],
    },
    {
      name: 'the payer does not have to be in the shares',
      expenses: [
        {
          paidBy: 'a',
          total: 3000,
          shares: [
            { memberId: 'b', amount: 1500 },
            { memberId: 'c', amount: 1500 },
          ],
        },
      ],
      expected: [
        { memberId: 'a', amount: 3000 },
        { memberId: 'b', amount: -1500 },
        { memberId: 'c', amount: -1500 },
      ],
    },
    {
      name: 'a repayment is an expense paid by the debtor and owed by the creditor',
      expenses: [
        {
          paidBy: 'a',
          total: 3000,
          shares: [
            { memberId: 'b', amount: 1500 },
            { memberId: 'c', amount: 1500 },
          ],
        },
        {
          paidBy: 'b',
          total: 1500,
          shares: [{ memberId: 'a', amount: 1500 }],
        },
      ],
      expected: [
        { memberId: 'a', amount: 1500 },
        { memberId: 'b', amount: 0 },
        { memberId: 'c', amount: -1500 },
      ],
    },
    {
      name: 'still lists a member whose balance is zero',
      expenses: [
        {
          paidBy: 'a',
          total: 1000,
          shares: [{ memberId: 'a', amount: 1000 }],
        },
      ],
      expected: [{ memberId: 'a', amount: 0 }],
    },
  ])('$name', ({ expenses, expected }) => {
    expect(calculateBalances(expenses)).toEqual(expected);
  });

  it('sorts the result by member id whatever the input order', () => {
    const result = calculateBalances([
      {
        paidBy: 'c',
        total: 3000,
        shares: [
          { memberId: 'c', amount: 1000 },
          { memberId: 'b', amount: 1000 },
          { memberId: 'a', amount: 1000 },
        ],
      },
    ]);

    expect(result.map((b) => b.memberId)).toEqual(['a', 'b', 'c']);
  });
  it('does not depend on the order of the expenses', () => {
    const first = {
      paidBy: 'a',
      total: 10000,
      shares: [
        { memberId: 'a', amount: 5000 },
        { memberId: 'b', amount: 5000 },
      ],
    };
    const second = {
      paidBy: 'b',
      total: 4000,
      shares: [
        { memberId: 'a', amount: 2000 },
        { memberId: 'b', amount: 2000 },
      ],
    };

    expect(calculateBalances([second, first])).toEqual(
      calculateBalances([first, second]),
    );
  });
  it('all balances add up to zero', () => {
    const balances = calculateBalances([
      {
        paidBy: 'a',
        total: 10001,
        shares: [
          { memberId: 'a', amount: 3334 },
          { memberId: 'b', amount: 3334 },
          { memberId: 'c', amount: 3333 },
        ],
      },
      {
        paidBy: 'c',
        total: 2500,
        shares: [
          { memberId: 'a', amount: 1000 },
          { memberId: 'b', amount: 1500 },
        ],
      },
      {
        paidBy: 'b',
        total: 777,
        shares: [{ memberId: 'd', amount: 777 }],
      },
    ]);

    const sum = balances.reduce((total, b) => total + b.amount, 0);
    expect(sum).toBe(0);
  });
  it('throws when the shares do not add up to the total', () => {
    expect(() =>
      calculateBalances([
        {
          paidBy: 'a',
          total: 10000,
          shares: [
            { memberId: 'a', amount: 5000 },
            { memberId: 'b', amount: 4999 },
          ],
        },
      ]),
    ).toThrow('add up to 9999');
  });
  it('throws when an expense has no shares', () => {
    expect(() =>
      calculateBalances([{ paidBy: 'a', total: 1000, shares: [] }]),
    ).toThrow('No member');
  });
});
