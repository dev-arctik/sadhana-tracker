// src/features/account/limits.ts
// The limits of a person's name and temple or city, the same as in the server's table "profiles", with a plain message for each.
// Each check returns the message to show, or null when the value is fine.
import { letters } from '@/lib/letters';

export const LIMITS = { nameMin: 2, name: 60, templeOrCity: 60 };

// One line without extra spaces. The server stores it the same way.
export const tidy = (text: string) => text.trim().replace(/\s+/g, ' ');

export function checkName(name: string): string | null {
  const count = letters(tidy(name));
  if (count === 0) return 'Write your name.';
  if (count < LIMITS.nameMin) return `Your name needs at least ${LIMITS.nameMin} letters.`;
  return count > LIMITS.name ? `Your name can have up to ${LIMITS.name} letters. Now it has ${count}.` : null;
}

export function checkTempleOrCity(text: string): string | null {
  const count = letters(tidy(text));
  return count > LIMITS.templeOrCity ? `The temple or city can have up to ${LIMITS.templeOrCity} letters. Now it has ${count}.` : null;
}
