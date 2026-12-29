// src/features/account/__tests__/sign-out-words-test.ts
// Tests for the words about cards that were not sent before signing out.
import { sayLeft, saySending } from '../sign-out-words';

const TODAY = '2026-12-29';
const AHEAD = '2027-01-01';
const say = (days: string[], goal: number | null = null, offline = true, goalIsAhead = false) => {
  const ready = { cards: days.filter((day) => day <= TODAY).length, goals: goal === null || goalIsAhead ? 0 : 1 };
  const { title, text } = sayLeft({ days, goal, ready, offline }, TODAY);
  return [title, ...text].join('\n');
};

test('several cards', () => {
  expect(say(['2026-12-27', '2026-12-28', TODAY])).toBe(
    `3 cards are not sent yet
Your cards for 27, 28 and 29 December are only on this phone. There is no internet to send them.
If you sign out now, they stay on this phone. They are sent when you sign in here again with the same Google account.
Do not remove the app before that, or these cards are lost.`,
  );
  expect(say(['2026-12-03', '2026-12-04', '2026-12-28', TODAY], null, false)).toContain('4 cards between 3 and 29 December are only on this phone. They could not be sent right now.');
});

test('one card, a goal, and both', () => {
  expect(say([TODAY], null, false)).toBe(
    `1 card is not sent yet
Your card for 29 December is only on this phone. It could not be sent right now.
If you sign out now, it stays on this phone. It is sent when you sign in here again with the same Google account.
Do not remove the app before that, or this card is lost.`,
  );
  expect(say([], 12)).toBe('Your new goal is not sent yet\nIf you sign out now, your goal of 12 rounds stays on this phone. It is sent when you sign in here again with the same Google account.');
  expect(say([TODAY], 1)).toBe(
    `1 card is not sent yet
Your card for 29 December and your new goal of 1 round are only on this phone. There is no internet to send them.
If you sign out now, they stay on this phone. They are sent when you sign in here again with the same Google account.
Do not remove the app before that, or this card and your new goal are lost.`,
  );
  expect(say(['2026-12-28', TODAY], 15)).toContain('Your cards for 28 and 29 December and your new goal of 15 rounds are only on this phone.');
  expect(say(['2026-12-03', '2026-12-04', '2026-12-28', TODAY], 15)).toContain('4 cards between 3 and 29 December, and your new goal of 15 rounds, are only on this phone.');
});

test('a day that has not come yet', () => {
  expect(say([AHEAD])).toBe(
    `1 card is not sent yet
Your card for 1 January 2027 is only on this phone. That day has not come yet, so the card cannot be sent.
If you sign out now, it stays on this phone. It is sent when that day has come and you are signed in here again with the same Google account.
Do not remove the app before that, or this card is lost.`,
  );
  const several = say([AHEAD, '2027-01-02']);
  expect(several).toContain('Those days have not come yet, so the cards cannot be sent.');
  expect(several).toContain('They are sent when those days have come and you are signed in here again with the same Google account.');
  expect(say([AHEAD], 8, false, true)).toContain('They are for days that have not come yet, so they cannot be sent.');
  expect(say([], 8, false, true)).toContain('It is for a day that has not come yet, so it cannot be sent. If you sign out now, your goal of 8 rounds stays on this phone. It is sent when that day has come and you are signed in here again');
});

test('while sending', () => {
  expect([[1, 0], [2, 1], [0, 1]].map(([cards, goals]) => saySending({ days: [], goal: null, ready: { cards, goals }, offline: false }))).toEqual(['Sending 1 card', 'Sending 2 cards', 'Sending your new goal']);
});
