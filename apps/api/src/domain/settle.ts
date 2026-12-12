import type { Balance, Grosze, MemberId, Transfer } from './types.js';
import { toGrosze } from './money.js';

interface Pending {
  memberId: MemberId;
  left: Grosze;
}

function bySizeThenId(a: Pending, b: Pending): number {
  return b.left - a.left || (a.memberId < b.memberId ? -1 : 1);
}

export function settle(balances: Balance[]): Transfer[] {
  for (const balance of balances) {
    toGrosze(balance.amount);
  }
  if (new Set(balances.map((b) => b.memberId)).size !== balances.length) {
    throw new Error('Duplicate member ids');
  }
  const sum = balances.reduce((total, b) => total + b.amount, 0);
  if (sum !== 0) {
    throw new Error(`Balances add up to ${sum}, expected 0`);
  }

  const creditors = balances
    .filter((b) => b.amount > 0)
    .map((b) => ({ memberId: b.memberId, left: b.amount }))
    .sort(bySizeThenId);
  const debtors = balances
    .filter((b) => b.amount < 0)
    .map((b) => ({ memberId: b.memberId, left: -b.amount }))
    .sort(bySizeThenId);

  const transfers: Transfer[] = [];
  let d = 0;
  let c = 0;
  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];
    if (debtor === undefined || creditor === undefined) {
      break;
    }
    const amount = Math.min(debtor.left, creditor.left);
    transfers.push({ from: debtor.memberId, to: creditor.memberId, amount });
    debtor.left -= amount;
    creditor.left -= amount;
    if (debtor.left === 0) {
      d += 1;
    }
    if (creditor.left === 0) {
      c += 1;
    }
  }
  return transfers;
}
