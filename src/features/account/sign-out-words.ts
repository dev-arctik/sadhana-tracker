// src/features/account/sign-out-words.ts
// What the windows of signing out say about cards and a goal that were not sent yet.
import type { Left } from '@/features/sync/sync';
import { dayList, dayRange } from '@/lib/dates';

const sayDays = (days: string[], today: string) => {
  if (days.length === 1) return `Your card for ${dayList(days, today)} is only on this phone.`;
  if (days.length <= 3) return `Your cards for ${dayList(days, today)} are only on this phone.`;
  return `${days.length} cards ${dayRange(days[0], days.at(-1)!, today, 'between')} are only on this phone.`;
};

const sayGoal = (goal: number) => `goal of ${goal} ${goal === 1 ? 'round' : 'rounds'}`;

export function saySending({ days, goal }: Left): string {
  if (days.length === 0 && goal !== null) return 'Sending your new goal';
  return days.length === 1 ? 'Sending 1 card' : `Sending ${days.length} cards`;
}

export function sayLeft({ days, goal, offline }: Left, today: string): { title: string; text: string[] } {
  const isOne = days.length + (goal === null ? 0 : 1) === 1;
  const [it, isAre, stays] = isOne ? ['it', 'is', 'stays'] : ['them', 'are', 'stay'];
  const why = offline ? `There is no internet to send ${it}.` : `${isOne ? 'It' : 'They'} could not be sent right now.`;
  const back = 'when you sign in here again with the same Google account.';
  if (days.length === 0 && goal !== null) {
    return {
      title: 'Your new goal is not sent yet',
      text: [`If you sign out now, your ${sayGoal(goal)} stays on this phone. It is sent ${back}`],
    };
  }
  const things = days.length === 1 ? 'this card is' : 'these cards are';
  return {
    title: days.length === 1 ? '1 card is not sent yet' : `${days.length} cards are not sent yet`,
    text: [
      `${sayDays(days, today)}${goal === null ? '' : ` Your new ${sayGoal(goal)} is not sent either.`} ${why}`,
      `If you sign out now, ${isOne ? 'it' : 'they'} ${stays} on this phone. ${isOne ? 'It' : 'They'} ${isAre} sent ${back}`,
      `Do not remove the app before that, or ${things} lost.`,
    ],
  };
}
