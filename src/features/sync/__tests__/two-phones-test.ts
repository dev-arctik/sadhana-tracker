// src/features/sync/__tests__/two-phones-test.ts
// Lets two phones of one person do things in a random order, with and without internet, and looks whether everybody ends with the same and the right cards.
// To look for rare cases: FIRST=1000 STORIES=300 npx jest two-phones
import type { Card } from '@/features/card/types';
import { addDays } from '@/lib/dates';

import { createPhone, day, newPerson, type Phone, type StandInServer, startServer } from './phones';

const STORIES = Number(process.env.STORIES ?? 40);
const FIRST = Number(process.env.FIRST ?? 1);

let server: StandInServer;
beforeAll(() => {
  server = startServer();
});
afterAll(() => server.stop());

// The same number gives the same story, so a failure can be played again.
function luck(seed: number) {
  let state = seed;
  return (count: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state >>> 8) % count;
  };
}

async function tell(seed: number) {
  const pick = luck(seed);
  const story: string[] = [];
  const person = await newPerson(server);
  let today = day(14);
  let minute = 0;
  const phones = { A: createPhone(server, today), B: createPhone(server, today) };
  const all = Object.entries(phones);
  // Answers take different times, so the requests of both phones mix.
  for (const [, { net }] of all) {
    net.before = async () => {
      for (let turns = pick(4); turns > 0; turns--) await new Promise(setImmediate);
    };
    net.after = net.before;
  }
  for (const [, phone] of all) await phone.signIn(person);
  // For each day the edit that was made last, which must win everywhere.
  const last = new Map<string, Omit<Card, 'malaGoal'>>();

  function act(name: string, phone: Phone) {
    // The clocks of both phones are right.
    phone.clock.now = new Date(phone.clock.now.getFullYear(), phone.clock.now.getMonth(), phone.clock.now.getDate(), 6, ++minute);
    if (pick(3) === 0) {
      const goal = 1 + pick(30);
      phone.cards.setGoal(goal);
      story.push(`${today}: ${name} sets the goal to ${goal}`);
      return;
    }
    const date = addDays(today, -pick(4));
    const change = pick(2) ? { rounds: pick(40) } : { reading: [{ minutes: 1 + pick(90), book: null }] };
    const before = JSON.stringify(phone.cards.getCard(date));
    phone.cards.updateCard(date, change);
    const { malaGoal, ...card } = phone.cards.getCard(date);
    if (JSON.stringify(phone.cards.getCard(date)) !== before) last.set(date, card);
    story.push(`${today}: ${name} saves ${date} with ${JSON.stringify(change)}, goal ${malaGoal}`);
  }

  for (let step = 0; step < 12; step++) {
    const [name, phone] = all[pick(2)];
    const kind = pick(7);
    if (kind === 0) {
      today = addDays(today, 1);
      for (const [, { clock }] of all) clock.now = new Date(clock.now.getFullYear(), clock.now.getMonth(), clock.now.getDate() + 1, 6);
    } else if (kind < 4) act(name, phone);
    else if (kind === 4) {
      story.push(`${name} syncs`);
      await phone.sync.wake();
    } else if (kind === 5) {
      story.push(`${name} signs out, the other goes on, and ${name} comes back`);
      phone.signOut(person);
      const [otherName, other] = all.find(([, one]) => one !== phone)!;
      if (pick(2)) act(otherName, other);
      if (pick(2)) await other.sync.wake();
      await phone.signIn(person);
    } else {
      story.push('both sync at once, and one saves something meanwhile');
      const runs = all.map(([, { sync }]) => sync.wake());
      for (let turns = pick(12); turns > 0; turns--) await new Promise(setImmediate);
      act(name, phone);
      await Promise.all(runs);
    }
  }
  for (let round = 0; round < 3; round++) for (const [, { sync }] of all) await sync.wake();
  for (const [, { sync }] of all) sync.stop();

  const goals = await server.sql<{ day: string; goal: number }>('select starts_on::text as day, goal from public.mala_goals where owner_id = $1 order by starts_on', [person.id]);
  const stored = await server.sql<{ date: string; goal: number }>('select card_date::text as date, mala_goal as goal from public.daily_cards where owner_id = $1 order by card_date', [person.id]);
  const rightGoal = (date: string) => (goals.filter((goal) => goal.day <= date).at(-1) ?? goals[0]).goal;
  return {
    story,
    found: all.map(([, phone]) => ({ goals: phone.goals(), cards: phone.days() })),
    right: { goals, cards: [...last.keys()].sort().map((date) => ({ ...last.get(date)!, malaGoal: rightGoal(date) })) },
    stored,
  };
}

test(`${STORIES} random stories end well`, async () => {
  for (let seed = FIRST; seed < FIRST + STORIES; seed++) {
    const { story, found, right, stored } = await tell(seed);
    try {
      for (const phone of found) expect(phone).toEqual(right);
      expect(stored).toEqual(right.cards.map(({ date, malaGoal }) => ({ date, goal: malaGoal })));
    } catch (error) {
      throw new Error(`Story ${seed}:\n${story.join('\n')}\n${(error as Error).message}`);
    }
  }
}, 600_000);
