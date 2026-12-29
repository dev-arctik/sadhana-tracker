// src/lib/letters.ts
// Counts letters the way the database does. JavaScript's own length counts an emoji as two.
export const letters = (text: string) => [...text].length;
