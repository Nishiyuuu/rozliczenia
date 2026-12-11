import type {
  Grosze,
  MemberId,
  Share,
  SharePercent,
  ShareWeight,
} from './types.js';
import { toGrosze } from './money.js';
import { sumShares } from './shares.js';

export function splitEqual(total: Grosze, memberIds: MemberId[]): Share[] {
  if (memberIds.length === 0 || new Set(memberIds).size !== memberIds.length) {
    throw new Error('No member to share with');
  }
  if (toGrosze(total) < 0) {
    throw new RangeError('Total must not be negative: ${total}');
  }

  const ordered = [...memberIds].sort();
  const base = Math.floor(total / ordered.length);
  const extra = total % ordered.length;
  return ordered.map((memberId, index) => ({
    memberId,
    amount: base + (index < extra ? 1 : 0),
  }));
}

export function splitByShares(total: Grosze, weights: ShareWeight[]): Share[] {
  if (
    weights.length === 0 ||
    new Set(weights.map((w) => w.memberId)).size !== weights.length
  ) {
    throw new Error('No member to share with');
  }
  if (weights.some((w) => !Number.isInteger(w.weight) || w.weight <= 0)) {
    throw new RangeError('Every weight must be a positive integer');
  }
  if (toGrosze(total) < 0) {
    throw new RangeError(`Total must not be negative: ${total}`);
  }

  const totalWeight = weights.reduce((sum, w) => sum + w.weight, 0);

  const rows = [...weights]
    .sort((a, b) => (a.memberId < b.memberId ? -1 : 1))
    .map((w) => ({
      memberId: w.memberId,
      amount: Math.floor((total * w.weight) / totalWeight),
      remainder: (total * w.weight) % totalWeight,
    }));

  const given = rows.reduce((sum, r) => sum + r.amount, 0);
  const leftover = total - given;

  const byRemainder = [...rows].sort((a, b) => b.remainder - a.remainder);
  for (const row of byRemainder.slice(0, leftover)) {
    row.amount += 1;
  }

  return rows.map(({ memberId, amount }) => ({ memberId, amount }));
}

export function splitExact(total: Grosze, amounts: Share[]): Share[] {
  toGrosze(total);
  if (total < 0) {
    throw new RangeError(`Total must not be negative: ${total}`);
  }
  if (amounts.length === 0) {
    throw new Error('No member to share with');
  }
  if (new Set(amounts.map((w) => w.memberId)).size !== amounts.length) {
    throw new Error('Duplicate member ids');
  }
  if (amounts.some((s) => !Number.isSafeInteger(s.amount) || s.amount < 0)) {
    throw new Error('Amounts must be non-negative integers');
  }
  const sum = sumShares(amounts);
  if (sum !== total) {
    throw new Error(`Amounts add up to ${sum}, expected ${total}`);
  }
  return [...amounts].sort((a, b) => (a.memberId < b.memberId ? -1 : 1));
}

export function splitByPercent(
  total: Grosze,
  percents: SharePercent[],
): Share[] {
  const sum = percents.reduce((s, p) => s + p.basisPoints, 0);
  if (sum !== 10000) {
    throw new Error(`Percentages add up to ${sum}, expected 10000`);
  }
  return splitByShares(
    total,
    percents.map((p) => ({ memberId: p.memberId, weight: p.basisPoints })),
  );
}
