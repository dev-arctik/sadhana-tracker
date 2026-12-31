// src/features/card/__tests__/follow-test.ts
// Tests for a form that is open while sync changes the card behind it.
import { entriesToStore, readingKind, type ReadingDraft } from '../entries';
import { follow } from '../follow';

type Value = { entries: ReadingDraft[]; open: number };
const contentOf = (value: Value) => JSON.stringify(entriesToStore(readingKind, value));
const filled = (...books: string[]): Value => ({ entries: books.length > 0 ? books.map((book) => ({ minutes: 20, book })) : [readingKind.blank], open: 0 });
const opened = (value: Value) => ({ value, startedFrom: contentOf(value) });

test('a form that nobody touched takes over what came from the other phone', () => {
  const now = follow(opened(filled()), filled('Gita'), contentOf);
  expect(now).toEqual({ form: opened(filled('Gita')), changed: false, replaces: false });
  // Also when only an empty entry was added, which would not be saved.
  expect(follow({ ...opened(filled('Gita')), value: { entries: [...filled('Gita').entries, readingKind.blank], open: 1 } }, filled(), contentOf).form).toEqual(opened(filled()));
});

test('a form that was changed stays, and knows that saving replaces the other one', () => {
  const form = { ...opened(filled()), value: filled('Mine') };
  expect(follow(form, filled(), contentOf)).toEqual({ form, changed: true, replaces: false });
  expect(follow(form, filled('Theirs'), contentOf)).toEqual({ form, changed: true, replaces: true });
  // Emptied on purpose is a change too.
  expect(follow({ ...opened(filled('Gita')), value: filled() }, filled('Gita', 'Other'), contentOf)).toMatchObject({ changed: true, replaces: true });
});

test('a form that says the same as the card has nothing to save, and follows from then on', () => {
  const now = follow({ ...opened(filled()), value: filled('Gita') }, filled('Gita'), contentOf);
  expect(now).toEqual({ form: opened(filled('Gita')), changed: false, replaces: false });
  expect(follow(now.form, filled('Later'), contentOf).form).toEqual(opened(filled('Later')));
});

test('the same form comes back while nothing happens, so the screen has nothing to do', () => {
  const form = opened(filled('Gita'));
  expect(follow(form, filled('Gita'), contentOf).form).toBe(form);
});

test('a role that nobody touched follows a change on another phone, so Save cannot put the old one back', () => {
  const sameText = (role: string) => role;
  expect(follow({ value: 'devotee', startedFrom: 'devotee' }, 'mentor', sameText)).toEqual({ form: { value: 'mentor', startedFrom: 'mentor' }, changed: false, replaces: false });
  // One that was chosen here stays, and the page asks which of the two to keep.
  expect(follow({ value: 'counsellor', startedFrom: 'devotee' }, 'mentor', sameText)).toMatchObject({ form: { value: 'counsellor' }, changed: true, replaces: true });
});
