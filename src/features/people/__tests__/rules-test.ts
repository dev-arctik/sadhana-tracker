// src/features/people/__tests__/rules-test.ts
// Tests for who may ask whom, how the People tab is sorted, and the words of the quiet lines.
import { between, canBecomeCounsellor, sortLinks, waysToAsk, whyNotAccept } from '../rules';
import type { Ask, Link } from '../types';
import { sayAsk, sayChange, sayClosed, sayEnd } from '../words';

const NONE = new Set<string>();
let last = 0;
const link = (change: Partial<Link> & { name?: string } = {}): Link => {
  const { name = 'Govinda Das', ...rest } = change;
  const id = String(++last);
  return { id, iAmDevotee: true, person: { id: name, name, templeOrCity: null }, kind: 'mentor', status: 'active', iAsked: true, createdAt: `2026-12-01T00:00:${id.padStart(2, '0')}Z`, closedAt: null, ...rest };
};
const say = (asks: Ask[]) => asks.map(sayAsk);
const names = (links: Link[]) => links.map(({ person }) => person.name);

describe('what can be asked', () => {
  const devotee = { role: 'devotee', hasCounsellor: false } as const;

  test('a devotee asks guides, and a second counsellor only on the way from Settings', () => {
    expect(waysToAsk({ role: 'counsellor' }, devotee, false)).toEqual({ asks: [{ kind: 'counsellor', iAmDevotee: true }, { kind: 'mentor', iAmDevotee: true }], note: null });
    expect(waysToAsk({ role: 'mentor' }, devotee, false)).toEqual({ asks: [{ kind: 'mentor', iAmDevotee: true }], note: null });
    expect(waysToAsk({ role: 'devotee' }, devotee, false)).toEqual({ asks: [], note: 'notAGuide' });
    const guided = { ...devotee, hasCounsellor: true };
    expect(waysToAsk({ role: 'counsellor' }, guided, false)).toEqual({ asks: [{ kind: 'mentor', iAmDevotee: true }], note: 'hasCounsellor' });
    expect(waysToAsk({ role: 'counsellor' }, guided, true)).toEqual({ asks: [{ kind: 'counsellor', iAmDevotee: true }], note: null });
    expect(waysToAsk({ role: 'mentor' }, guided, true)).toEqual({ asks: [], note: 'notACounsellor' });
    expect(waysToAsk({ role: 'mentor' }, guided, false).note).toBeNull();
  });

  test('a guide can also offer', () => {
    expect(say(waysToAsk({ role: 'devotee' }, { role: 'mentor', hasCounsellor: true }, false).asks)).toEqual(['Ask to be their mentor']);
    expect(say(waysToAsk({ role: 'devotee' }, { role: 'counsellor', hasCounsellor: false }, false).asks)).toEqual(['Ask to be their counsellor', 'Ask to be their mentor']);
    expect(say(waysToAsk({ role: 'mentor' }, { role: 'mentor', hasCounsellor: false }, false).asks)).toEqual(['Ask to be my mentor', 'Ask to be their mentor']);
    expect(waysToAsk({ role: 'counsellor' }, { role: 'counsellor', hasCounsellor: false }, false).asks).toHaveLength(4);
  });

  test('a hidden person looks the same as a counsellor for everybody', () => {
    for (const role of ['devotee', 'mentor', 'counsellor'] as const) {
      for (const hasCounsellor of [false, true]) {
        for (const changing of [false, true]) expect(waysToAsk({ role: null }, { role, hasCounsellor }, changing)).toEqual(waysToAsk({ role: 'counsellor' }, { role, hasCounsellor }, changing));
      }
    }
  });

  test('a mentor who is a counsellor, or hidden, can become my counsellor', () => {
    expect(canBecomeCounsellor(link(), 'counsellor', devotee, false)).toBe(true);
    expect(canBecomeCounsellor(link(), null, devotee, false)).toBe(true);
    expect(canBecomeCounsellor(link(), 'mentor', devotee, false)).toBe(false);
    expect(canBecomeCounsellor(link(), 'counsellor', { ...devotee, hasCounsellor: true }, false)).toBe(false);
    expect(canBecomeCounsellor(link(), null, { ...devotee, hasCounsellor: true }, true)).toBe(true);
    expect(canBecomeCounsellor(link({ kind: 'counsellor' }), 'counsellor', devotee, true)).toBe(false);
  });

  test('what keeps somebody from accepting', () => {
    const asked = (change: Partial<Link>) => link({ status: 'pending', iAsked: false, ...change });
    expect(whyNotAccept(asked({ iAmDevotee: false }), devotee)).toBe('role');
    expect(whyNotAccept(asked({ iAmDevotee: false, kind: 'counsellor' }), { role: 'mentor', hasCounsellor: false })).toBe('role');
    expect(whyNotAccept(asked({ iAmDevotee: false, kind: 'counsellor' }), { role: 'counsellor', hasCounsellor: true })).toBeNull();
    expect(whyNotAccept(asked({ kind: 'counsellor' }), { role: 'devotee', hasCounsellor: true })).toBe('counsellor');
    expect(whyNotAccept(asked({ kind: 'mentor' }), { role: 'devotee', hasCounsellor: true })).toBeNull();
  });
});

describe('the People tab', () => {
  test('sorts everybody into their place', () => {
    const links = [
      link({ name: 'Old wish', status: 'pending' }),
      link({ name: 'New wish', status: 'pending' }),
      link({ name: 'Asks me', status: 'pending', iAsked: false }),
      link({ name: 'Zara' }),
      link({ name: 'Bhakta' }),
      link({ name: 'Keshava', kind: 'counsellor' }),
      link({ name: 'My devotee', iAmDevotee: false }),
    ];
    const { toAnswer, waiting, counsellor, mentors, devotees, closed } = sortLinks(links, NONE);
    expect([names(toAnswer), names(waiting), counsellor?.person.name, names(mentors), names(devotees), closed]).toEqual([['Asks me'], ['New wish', 'Old wish'], 'Keshava', ['Bhakta', 'Zara'], ['My devotee'], []]);
    expect(names(between(links, 'Zara'))).toEqual(['Zara']);
  });

  test('shows only the last quiet line about somebody, and none once it is removed', () => {
    const closed = (day: string, change: Partial<Link> & { name?: string } = {}) => link({ status: 'declined', closedAt: `2026-12-${day}T00:00:00Z`, ...change });
    const [first, second, other] = [closed('10'), closed('12'), closed('11', { name: 'Radha' })];
    expect(sortLinks([first, second, other], NONE).closed).toEqual([second, other]);
    expect(sortLinks([first, second, other], new Set([second.id])).closed).toEqual([other]);
    // Being asked as counsellor is another matter than being asked as mentor.
    expect(sortLinks([first, closed('13', { kind: 'counsellor' })], NONE).closed).toHaveLength(2);
  });

  test('a quiet line says what is still there', () => {
    const declined = (change: Partial<Link> & { name?: string } = {}) => link({ status: 'declined', closedAt: '2026-12-10T00:00:00Z', ...change });
    const counsellor = link({ name: 'Keshava Das', kind: 'counsellor' });
    expect(sayClosed(declined(), [])).toEqual({ heading: 'Your request', title: 'Govinda Das did not accept', text: 'They cannot see your full cards. You can ask another mentor.', find: 'Find a mentor' });
    expect(sayClosed(declined({ kind: 'counsellor' }), []).find).toBe('Find a counsellor');
    expect(sayClosed(declined({ kind: 'counsellor' }), [counsellor])).toMatchObject({ text: 'Keshava Das is still your counsellor.', find: null });
    expect(sayClosed(declined({ kind: 'counsellor' }), [link(), counsellor])).toMatchObject({ text: 'They are still your mentor, so they still see your full cards and the comments between you.', find: null });
    expect(sayClosed(declined({ iAmDevotee: false }), [])).toMatchObject({ text: 'You cannot see their full cards.', find: null });
    expect(sayClosed(declined({ status: 'ended' }), [])).toMatchObject({ heading: 'A link has ended', title: 'Govinda Das ended the link', find: null });
    expect(sayClosed(declined({ status: 'ended', iAmDevotee: false }), []).text).toBe('You can no longer see their full cards or the comments between you.');
  });

  test('when one of two links with the same person ends, no text says that cards or comments are closed', () => {
    const LOST = /no longer|cannot/;
    const ended = (change: Partial<Link>) => link({ kind: 'counsellor', status: 'ended', closedAt: '2026-12-10T00:00:00Z', ...change });
    const still = { guide: 'They are still your mentor, so they still see your full cards and the comments between you.', devotee: 'You are still their mentor, so you still see their full cards and the comments between you.' };
    for (const [iAmDevotee, text] of [[true, still.guide], [false, still.devotee]] as const) {
      const mentor = link({ iAmDevotee });
      const counsellor = link({ iAmDevotee, kind: 'counsellor' });
      expect(sayClosed(ended({ iAmDevotee }), [mentor])).toMatchObject({ title: 'Govinda Das ended the link as counsellor', text, find: null });
      expect(sayClosed(ended({ iAmDevotee, status: 'declined' }), [mentor])).toMatchObject({ text, find: null });
      expect(sayEnd(counsellor, [mentor, counsellor])[0]).toBe(`This ends only the link as counsellor. ${text}`);
      expect(sayEnd(counsellor, [mentor, counsellor]).join()).not.toMatch(LOST);
      // Only an active link of the same person, in the same direction, keeps anything open.
      const others = [counsellor, link({ iAmDevotee, name: 'Somebody Else' }), link({ iAmDevotee, status: 'pending' }), link({ iAmDevotee: !iAmDevotee })];
      expect(sayEnd(counsellor, others)[0]).toMatch(LOST);
      expect(sayClosed(ended({ iAmDevotee }), others.slice(1)).text).toMatch(LOST);
    }
  });

  test('a change of counsellor says what the present one still sees', () => {
    const counsellor = link({ name: 'Keshava Das', kind: 'counsellor' });
    expect(sayChange(counsellor, [counsellor], 'Govinda Das')).toBe('Keshava Das stays your counsellor until Govinda Das accepts. Then Keshava Das can no longer see your full cards or read the comments between you.');
    expect(sayChange(counsellor, [counsellor, link({ name: 'Keshava Das' })], 'Govinda Das')).toBe('Keshava Das stays your counsellor until Govinda Das accepts. Then Keshava Das stays your mentor, and still sees your full cards and the comments between you.');
  });
});
