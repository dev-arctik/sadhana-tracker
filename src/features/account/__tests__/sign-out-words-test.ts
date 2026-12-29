// src/features/account/__tests__/sign-out-words-test.ts
// Tests for the words about cards that were not sent before signing out.
import { sayLeft, saySending } from '../sign-out-words';

const TODAY = '2026-12-29';
const say = (days: string[], goal: number | null = null, offline = true) => {
  const { title, text } = sayLeft({ days, goal, offline }, TODAY);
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
  expect(say([TODAY], 1)).toContain('Your new goal of 1 round is not sent either. There is no internet to send them.\nIf you sign out now, they stay on this phone. They are sent');
});

test('while sending', () => {
  const left = { goal: null, offline: false };
  expect([saySending({ ...left, days: [TODAY] }), saySending({ ...left, days: ['2026-12-28', TODAY] }), saySending({ ...left, days: [], goal: 4 })]).toEqual(['Sending 1 card', 'Sending 2 cards', 'Sending your new goal']);
});
