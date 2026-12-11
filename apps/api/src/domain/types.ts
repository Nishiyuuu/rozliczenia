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
