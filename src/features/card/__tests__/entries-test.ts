// src/features/card/__tests__/entries-test.ts
// Tests for filling in reading, lecture hearing and seva: what is kept, what is asked for, and how links are completed.
import { entriesToStore, filledEntries, findProblem, hearingKind, type ReadingDraft, readingKind, sevaKind, tidyLink } from '../entries';

const read: ReadingDraft = { minutes: 15, book: 'Bhagavad-gītā As It Is' };

test('an entry that was never touched is left out', () => {
  expect(filledEntries(readingKind, [read, readingKind.blank])).toEqual([read]);
  expect(filledEntries(hearingKind, [hearingKind.blank, { minutes: null, notes: ' ', link: ' ' }])).toEqual([]);
  expect(filledEntries(sevaKind, [sevaKind.blank])).toEqual([]);
  expect(findProblem(readingKind, [read, readingKind.blank])).toBeNull();
});

test('"Another book" without a name and time is asked for, not dropped', () => {
  expect(findProblem(readingKind, [read, { minutes: null, book: '', ownBook: true }])).toEqual({ index: 1, problem: { message: 'Add the time you spent reading and the name of the book.', fields: ['minutes', 'book'] } });
  expect(findProblem(readingKind, [{ minutes: 5, book: '  ', ownBook: true }, read])).toEqual({ index: 0, problem: { message: 'Write the name of the book.', fields: ['book'] } });
});

test('a typed book name that is also in the list is saved like any other', () => {
  expect(readingKind.tidy({ minutes: 5, book: 'The Nectar of Devotion ', ownBook: true })).toEqual({ minutes: 5, book: 'The Nectar of Devotion' });
});

test('every other half-filled entry is asked for too', () => {
  expect(findProblem(hearingKind, [{ minutes: null, notes: 'Class', link: null }])?.problem.message).toMatch(/Add the time/);
  expect(findProblem(sevaKind, [{ description: ' ', minutes: 30 }])?.problem.message).toMatch(/Write what seva/);
  expect(findProblem(hearingKind, [{ minutes: 5, notes: null, link: 'https://' }])?.problem.message).toMatch(/link/);
});

test.each([
  ['youtube.com/watch?v=x', 'https://youtube.com/watch?v=x'],
  ['  www.youtube.com/x ', 'https://www.youtube.com/x'],
  ['example.com:8080/a?next=http://b.in', 'https://example.com:8080/a?next=http://b.in'],
  ['http://a.in', 'http://a.in'],
  ['HTTPS://a.in', 'HTTPS://a.in'],
  ['ftp://a.in', 'ftp://a.in'],
  ['  ', null],
  [null, null],
])('the link %p becomes %p', (typed, link) => {
  expect(tidyLink(typed)).toBe(link);
});

test.each(['hello', 'two words', 'javascript:alert(1)', 'mailto:a@b.in', 'http://a b', 'https://'])('%s is not a link, also after it was completed', (typed) => {
  expect(findProblem(hearingKind, [{ minutes: 5, notes: null, link: typed }])?.problem.message).toMatch(/link/);
});

test('the field that has to be corrected is named', () => {
  const link = 'https://a.in';
  expect(findProblem(hearingKind, [{ minutes: null, notes: 'Class', link }])?.problem.fields).toEqual(['minutes']);
  expect(findProblem(hearingKind, [{ minutes: 5, notes: null, link: 'hello' }])?.problem.fields).toEqual(['link']);
  expect(findProblem(hearingKind, [{ minutes: 5, notes: 'a'.repeat(2001), link }])?.problem.fields).toEqual(['notes']);
  expect(findProblem(sevaKind, [{ description: '', minutes: 5 }])?.problem.fields).toEqual(['description']);
  expect(findProblem(sevaKind, [{ description: 'Kitchen', minutes: 5000 }])?.problem.fields).toEqual(['minutes']);
});

test('"No seva today" stores nothing that was typed, and without it the typed seva is stored again', () => {
  const entries = [{ description: 'Kitchen ', minutes: 30 }];
  expect(entriesToStore(sevaKind, { entries, isNone: true })).toEqual([]);
  expect(entriesToStore(sevaKind, { entries, isNone: false })).toEqual([{ description: 'Kitchen', minutes: 30 }]);
});
