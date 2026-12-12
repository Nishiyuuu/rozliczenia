import type { Balance, Expense, Grosze, MemberId } from './types.js';
import { splitExact } from './split.js';

export function calculateBalances(expenses: Expense[]): Balance[] {
  const balances = new Map<MemberId, Grosze>();

  const add = (memberId: MemberId, delta: Grosze): void => {
    balances.set(memberId, (balances.get(memberId) ?? 0) + delta);
  };

  for (const expense of expenses) {
    const shares = splitExact(expense.total, expense.shares);
    add(expense.paidBy, expense.total);
    for (const share of shares) {
      add(share.memberId, -share.amount);
    }
  }

  return [...balances.entries()]
    .map(([memberId, amount]) => ({ memberId, amount }))
    .sort((a, b) => (a.memberId < b.memberId ? -1 : 1));
}
