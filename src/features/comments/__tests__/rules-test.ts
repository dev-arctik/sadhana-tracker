// src/features/comments/__tests__/rules-test.ts
// Tests for conversations: their order, who can reply, which day has something new, and the words around a comment.
import type { Link } from '@/features/people/types';

import { newestDay, newestReply, toConversations } from '../rules';
import type { Comment } from '../types';
import { checkComment, sayOnlyYou, saySendProblem, sayWhen } from '../words';

const ME = 'ananda';
const comment = (id: string, guide: string, author: string, at = `2026-12-28T10:00:0${id}Z`, day = '2026-12-28'): Comment => ({ id, owner: ME, day, guide, author, text: id, at });
const link = (person: string, status: Link['status'] = 'active', iAmDevotee = true): Link => ({ id: person, iAmDevotee, person: { id: person, name: person, templeOrCity: null }, kind: 'mentor', status, iAsked: true, createdAt: '', closedAt: null });
const nameOf = (person: string) => person;
const NONE = new Set<string>();

test('one conversation for each guide, new ones first and then by name, with the oldest words on top', () => {
  const comments = [comment('3', 'madhavi', ME), comment('1', 'madhavi', 'madhavi'), comment('2', 'keshava', 'keshava'), comment('4', 'arjuna', 'arjuna')];
  const names = (fresh: string[]) => toConversations(comments, new Set(fresh), [], nameOf).map(({ guide }) => guide);
  expect(names([])).toEqual(['arjuna', 'keshava', 'madhavi']);
  expect(names(['1'])).toEqual(['madhavi', 'arjuna', 'keshava']);
  expect(toConversations(comments, NONE, [], nameOf)[2].comments.map(({ id }) => id)).toEqual(['1', '3']);
  expect(toConversations([], NONE, [], nameOf)).toEqual([]);
});

test('I can reply while the link is active and the guide has words there', () => {
  const canReply = (comments: Comment[], links: Link[] | null) => toConversations(comments, NONE, links, nameOf).map((one) => [one.isLinked, one.canReply]);
  const both = [comment('1', 'keshava', 'keshava'), comment('2', 'keshava', ME)];
  expect(canReply(both, [link('keshava')])).toEqual([[true, true]]);
  expect(canReply([both[1]], [link('keshava')])).toEqual([[true, false]]);
  expect(canReply(both, [link('keshava', 'ended')])).toEqual([[false, false]]);
  expect(canReply(both, [link('keshava', 'pending')])).toEqual([[false, false]]);
  // I am the guide of Keshava, which does not make Keshava mine.
  expect(canReply(both, [link('keshava', 'active', false)])).toEqual([[false, false]]);
  expect(canReply(both, [])).toEqual([[false, false]]);
  // Nothing is said about the link as long as it is not known.
  expect(canReply(both, null)).toEqual([[null, false]]);
});

test('Today points to the newest earlier day, and a devotee’s page opens at the newest reply', () => {
  const news = [comment('5', 'keshava', 'keshava', '2026-12-29T09:00:00Z', '2026-12-20'), comment('6', 'madhavi', 'madhavi', '2026-12-29T07:00:00Z', '2026-12-27'), comment('7', 'keshava', 'keshava', '2026-12-29T08:00:00Z', '2026-12-27'), comment('8', 'keshava', 'keshava', '2026-12-29T10:00:00Z', '2026-12-29')];
  expect(newestDay(news, ME, '2026-12-29')).toMatchObject({ id: '7' });
  expect(newestDay(news, ME, '2026-12-27')).toMatchObject({ id: '5' });
  expect(newestDay(news, 'somebody else', '2026-12-29')).toBeNull();
  expect(newestReply(news.slice(0, 3), ME)).toBe('2026-12-20');
  expect(newestReply(news, 'radha')).toBeNull();
});

describe('words', () => {
  const at = (day: number, hour: number, minute: number, year = 2026) => new Date(year, 11, day, hour, minute).toISOString();

  test('the time, and the date only when it is another one', () => {
    const now = new Date(2026, 11, 29, 21, 0);
    expect(sayWhen(at(29, 20, 5), now, false)).toBe('8:05 pm');
    expect(sayWhen(at(29, 20, 5), now, true)).toBe('20:05');
    expect(sayWhen(at(28, 20, 20), now, false)).toBe('28 December, 8:20 pm');
    expect(sayWhen(at(28, 0, 0, 2025), now, false)).toBe('28 December 2025, 12:00 am');
    // At one at night it still is yesterday's sadhana day, but the date of an evening comment is another one.
    expect(sayWhen(at(28, 23, 0), new Date(2026, 11, 29, 1, 0), false)).toBe('28 December, 11:00 pm');
  });

  test('what is wrong with a comment', () => {
    expect(checkComment('')).toBe('Write something first.');
    expect(checkComment(' \n\u200b ')).toBe('Write something first.');
    expect(checkComment('🙏'.repeat(1000))).toBeNull();
    expect(checkComment('a'.repeat(1012))).toBe('The comment can have up to 1000 letters. Now it has 1012.');
  });

  test('who can read it, and why it was not sent', () => {
    expect(sayOnlyYou('Keshava Das', true)).toBe('Only you and Keshava Das can read this');
    expect(sayOnlyYou('Keshava Das', null)).toBe('Only you and Keshava Das can read this');
    expect(sayOnlyYou('Keshava Das', false)).toBe('Only you can read this now. The link has ended.');
    expect(saySendProblem('notAllowed')).toBe('You can no longer write here. Nothing was sent.');
    expect(saySendProblem('offline')).toBe('There is no internet. Connect your phone and try again.');
  });
});
