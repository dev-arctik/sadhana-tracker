// src/features/account/sign-out-words.ts
// What the windows of signing out say about cards and a goal that were not sent yet.
import type { Left } from '@/features/sync/sync';
import { dayList, dayRange } from '@/lib/dates';

const sayGoal = (goal: number) => `goal of ${goal} ${goal === 1 ? 'round' : 'rounds'}`;

function sayWhat({ days, goal }: Left, today: string): string {
  if (days.length > 3) return `${days.length} cards ${dayRange(days[0], days.at(-1)!, today, 'between')}${goal === null ? '' : `, and your new ${sayGoal(goal)},`} are only on this phone.`;
  const cards = `Your ${days.length === 1 ? 'card' : 'cards'} for ${dayList(days, today)}`;
  if (goal !== null) return `${cards} and your new ${sayGoal(goal)} are only on this phone.`;
  return `${cards} ${days.length === 1 ? 'is' : 'are'} only on this phone.`;
}

export function saySending({ ready }: Left): string {
  if (ready.cards === 0) return 'Sending your new goal';
  return ready.cards === 1 ? 'Sending 1 card' : `Sending ${ready.cards} cards`;
}

export function sayLeft(left: Left, today: string): { title: string; text: string[] } {
  const { days, goal, ready, offline } = left;
  const isOne = days.length + (goal === null ? 0 : 1) === 1;
  // Nothing here can be sent today. That only happens when the phone's date was once ahead.
  const isAhead = ready.cards + ready.goals === 0;
  const day = isOne ? 'that day has' : 'those days have';
  const back = `when ${isAhead ? `${day} come and ` : ''}you ${isAhead ? 'are signed' : 'sign'} in here again with the same Google account.`;
  if (days.length === 0 && goal !== null) {
    return {
      title: 'Your new goal is not sent yet',
      text: [`${isAhead ? 'It is for a day that has not come yet, so it cannot be sent. ' : ''}If you sign out now, your ${sayGoal(goal)} stays on this phone. It is sent ${back}`],
    };
  }
  // The window does not name the day of the goal, so "those days" would not be clear there.
  const notYet = goal === null ? `${isOne ? 'That day has' : 'Those days have'} not come yet, so ${isOne ? 'the card' : 'the cards'} cannot be sent.` : 'They are for days that have not come yet, so they cannot be sent.';
  const why = isAhead
    ? notYet
    : offline
      ? `There is no internet to send ${isOne ? 'it' : 'them'}.`
      : `${isOne ? 'It' : 'They'} could not be sent right now.`;
  const these = days.length === 1 ? 'this card' : 'these cards';
  const things = goal === null ? `${these} ${days.length === 1 ? 'is' : 'are'}` : `${these} and your new goal are`;
  return {
    title: days.length === 1 ? '1 card is not sent yet' : `${days.length} cards are not sent yet`,
    text: [
      `${sayWhat(left, today)} ${why}`,
      `If you sign out now, ${isOne ? 'it stays' : 'they stay'} on this phone. ${isOne ? 'It is' : 'They are'} sent ${back}`,
      `Do not remove the app before that, or ${things} lost.`,
    ],
  };
}
