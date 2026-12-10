import type { Share, Grosze, SplitType } from './types.js';

export function sumShares(shares: Share[]): Grosze {
  let total = 0;
  for (const share of shares) {
    total += share.amount;
  }
  return total;
}

export function describeSplit(type: SplitType): string {
  switch (type) {
    case 'equal':
      return 'Split equally';
    case 'shares':
      return 'Split by shares';
    case 'exact':
      return 'Split by exact amounts';
    case 'percent':
      return 'Split by percentages';
  }
}
