export type MemberId = string;
export type Grosze = number;
export type SplitType = 'equal' | 'shares' | 'exact' | 'percent';

export interface Share {
  memberId: MemberId;
  amount: Grosze;
}

export interface ShareWeight {
  memberId: MemberId;
  weight: number;
}

export interface SharePercent {
  memberId: MemberId;
  basisPoints: number;
}

export interface Expense {
  paidBy: MemberId;
  total: Grosze;
  shares: Share[];
}

export interface Balance {
  memberId: MemberId;
  amount: Grosze;
}

export interface Transfer {
  from: MemberId;
  to: MemberId;
  amount: Grosze;
}
