import type { Grosze, MemberId, Share } from './types.js';
import { toGrosze } from './money.js';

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
