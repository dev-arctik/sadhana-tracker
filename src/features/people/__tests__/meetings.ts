// src/features/people/__tests__/meetings.ts
// Test helper: people with phones of their own who know each other, for all tests about links, devotees and comments.
import { createPhone, day, newPerson, type Person, type Phone, type StandInServer } from '@/features/sync/__tests__/phones';

type Who = NonNullable<Parameters<typeof newPerson>[3]>;

export const linksOf = ({ people }: Phone) => (people.getState().links ?? []).map(({ person, kind, status, iAsked, iAmDevotee }) => [person.name, kind, status, iAsked, iAmDevotee]);

export async function until(isDone: () => boolean) {
  for (let tries = 0; !isDone(); tries++) {
    if (tries > 200) throw new Error('This never happened.');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

export const quietly = () => jest.spyOn(console, 'error').mockImplementation(() => {});

export function createMeetings(server: StandInServer) {
  const someone = (who: Who = {}) => newPerson(server, 16, day(20), who);
  const phoneOf = (person: Person) => createPhone(server).meet(person);

  // The devotee asks and the guide accepts.
  async function link(mine: Phone, theirs: Phone, guide: Person, kind: 'mentor' | 'counsellor' = 'mentor') {
    expect(await mine.people.ask(guide.id, { kind, iAmDevotee: true })).toBeNull();
    await theirs.people.load();
    const asked = theirs.people.getState().links!.find(({ status }) => status === 'pending')!;
    expect(await theirs.people.answer(asked.id, true)).toBeNull();
    await mine.people.load();
  }

  // Two people who know each other already.
  async function linked(kind: 'mentor' | 'counsellor' = 'mentor') {
    const [devotee, guide] = [await someone({ name: 'Ananda' }), await someone({ name: 'Govinda', role: 'counsellor' })];
    const [mine, theirs] = [await phoneOf(devotee), await phoneOf(guide)];
    await link(mine, theirs, guide, kind);
    return { devotee, guide, mine, theirs };
  }

  return { someone, phoneOf, link, linked };
}
