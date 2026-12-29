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

// What a try could send now. The server takes no card for a day that has not come yet. There can only be one when the phone's date was once ahead.
export const sendable = ({ days, goal }: Left, today: string) => ({ cards: days.filter((day) => day <= today).length, goal });

export function saySending(left: Left, today: string): string {
  const { cards, goal } = sendable(left, today);
  if (cards === 0 && goal !== null) return 'Sending your new goal';
  return cards === 1 ? 'Sending 1 card' : `Sending ${cards} cards`;
}

export function sayLeft({ days, goal, offline }: Left, today: string): { title: string; text: string[] } {
  const isOne = days.length + (goal === null ? 0 : 1) === 1;
  const [it, isAre, stays] = isOne ? ['it', 'is', 'stays'] : ['them', 'are', 'stay'];
  const isAhead = goal === null && days.every((day) => day > today);
  const why = isAhead ? `${isOne ? 'Its day has' : 'Their days have'} not come yet, so ${isOne ? 'it' : 'they'} cannot be sent.` : offline ? `There is no internet to send ${it}.` : `${isOne ? 'It' : 'They'} could not be sent right now.`;
  const back = 'when you sign in here again with the same Google account.';
  if (days.length === 0 && goal !== null) {
    return {
      title: 'Your new goal is not sent yet',
      text: [`If you sign out now, your ${sayGoal(goal)} stays on this phone. It is sent ${back}`],
    };
  }
  const cards = days.length === 1 ? 'this card' : 'these cards';
  const things = goal === null ? `${cards} ${days.length === 1 ? 'is' : 'are'}` : `${cards} and your new goal are`;
  return {
    title: days.length === 1 ? '1 card is not sent yet' : `${days.length} cards are not sent yet`,
    text: [
      `${sayDays(days, today)}${goal === null ? '' : ` Your new ${sayGoal(goal)} is not sent either.`} ${why}`,
      `If you sign out now, ${isOne ? 'it' : 'they'} ${stays} on this phone. ${isOne ? 'It' : 'They'} ${isAre} sent ${back}`,
      `Do not remove the app before that, or ${things} lost.`,
    ],
  };
}
