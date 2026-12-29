// src/features/card/entries.ts
// How each kind of entry (reading, lecture hearing, seva) is tidied, checked and compared while a person fills it in.
// Plain rules without a screen, so they can be tested on their own.
import { checkHearing, checkReading, checkSeva, type Problem } from './limits';
import { sayHearing, sayReading, saySeva } from './summary';
import type { Draft, Hearing, Reading, Seva } from './types';

export type EntryKind<Filling> = {
  blank: Filling;
  isBlank: (entry: Filling) => boolean;
  // Removes spaces around texts and turns an empty text into "not filled in".
  tidy: (entry: Filling) => Filling;
  check: (entry: Filling) => Problem | null;
  say: (entry: Filling) => string | null;
};

// ownBook is true while "Another book" is chosen. It is remembered apart from the name, because a name being typed can match a book in the list.
export type ReadingDraft = Draft<Reading> & { ownBook?: boolean };

export const readingKind: EntryKind<ReadingDraft> = {
  blank: { minutes: null, book: null },
  // An empty name still counts as something: "Another book" was chosen and its name is missing.
  isBlank: ({ minutes, book }) => minutes === null && book === null,
  tidy: ({ minutes, book }) => ({ minutes, book: book === null ? null : book.trim() }),
  check: checkReading,
  say: (entry) => sayReading([entry]),
};

// People often type an address without its beginning, as they see it in the browser.
export function tidyLink(link: string | null): string | null {
  const text = link?.trim();
  if (!text) return null;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
}

export const hearingKind: EntryKind<Draft<Hearing>> = {
  blank: { minutes: null, notes: null, link: null },
  isBlank: ({ minutes, notes, link }) => minutes === null && !notes && !link,
  tidy: ({ minutes, notes, link }) => ({ minutes, notes: notes?.trim() || null, link: tidyLink(link) }),
  check: checkHearing,
  say: (entry) => sayHearing([entry]),
};

export const sevaKind: EntryKind<Seva> = {
  blank: { description: '', minutes: null },
  isBlank: ({ minutes, description }) => minutes === null && !description,
  tidy: ({ minutes, description }) => ({ description: description.trim(), minutes }),
  check: checkSeva,
  say: (entry) => saySeva([entry]),
};

// The entries that would be saved. An entry that was added but never touched is left out.
export const filledEntries = <Filling>({ tidy, isBlank }: EntryKind<Filling>, entries: Filling[]) => entries.map(tidy).filter((entry) => !isBlank(entry));

// What is stored when Save is touched. With "none that day" chosen the form is only hidden, so what was typed is still there and must not be stored.
export const entriesToStore = <Filling>(kind: EntryKind<Filling>, { entries, isNone }: { entries: Filling[]; isNone?: boolean }) => (isNone ? [] : filledEntries(kind, entries));

// The first entry that cannot be saved yet, with what is wrong in it.
export function findProblem<Filling>(kind: EntryKind<Filling>, entries: Filling[]): { index: number; problem: Problem } | null {
  for (const [index, entry] of entries.entries()) {
    const tidied = kind.tidy(entry);
    const problem = kind.isBlank(tidied) ? null : kind.check(tidied);
    if (problem) return { index, problem };
  }
  return null;
}
