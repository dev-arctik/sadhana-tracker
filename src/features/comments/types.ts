// src/features/comments/types.ts
// Comments between a devotee and one guide (mentor or counsellor) on one day. They stay in memory and are never written to the phone.

// A conversation belongs to a day of the devotee (owner) and to one guide. author is one of the two.
export type Comment = { id: string; owner: string; day: string; guide: string; author: string; text: string; at: string };

// A comment by the other person that I have not read.
export type News = Omit<Comment, 'author' | 'text'>;
