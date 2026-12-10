export type MemberId = string;
export type Grosze = number;
export type SplitType = 'equal' | 'shares' | 'exact' | 'percent';

export interface Share {
  memberId: MemberId;
  amount: Grosze;
}

export type BookId = string;
export type Status = 'available' | 'borrowed' | 'lost';

export interface Book {
  id: BookId;
  title: string;
  pages: number;
  note?: string;
}

export function totalPages(books: Book[]): number {
  let total = 0;
  for (const book of books) {
    total += book.pages;
  }
  return total;
}

export function statusLabel(status: Status): string {
  switch (status) {
    case 'available':
      return 'On the shelf';
    case 'borrowed':
      return 'Borrowed';
    case 'lost':
      return 'Lost';
  }
}
