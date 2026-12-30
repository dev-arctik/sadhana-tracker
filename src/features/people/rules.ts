// src/features/people/rules.ts
// Who may ask whom for what, and how the links are sorted for the People tab. The server checks the same rules again.
// A hidden person is always treated alike: the answer depends only on me, so nothing tells their role or whether they have a counsellor.
import type { Role } from '@/features/account/types';

import type { Ask, Link, LinkKind, Person } from './types';

// The same as private.can_help on the server.
export const canHelp = (role: Role, kind: LinkKind) => role === 'counsellor' || (role === 'mentor' && kind === 'mentor');

const byName = (one: Link, other: Link) => one.person.name.localeCompare(other.person.name);
const newestFirst = (one: Link, other: Link) => (other.closedAt ?? other.createdAt).localeCompare(one.closedAt ?? one.createdAt);

export const myCounsellor = (links: Link[]) => links.find((link) => link.status === 'active' && link.iAmDevotee && link.kind === 'counsellor') ?? null;

const samePlace = (one: Link, other: Link) => one.person.id === other.person.id && one.iAmDevotee === other.iAmDevotee && one.kind === other.kind;

export type Sorted = { toAnswer: Link[]; waiting: Link[]; closed: Link[]; counsellor: Link | null; mentors: Link[]; devotees: Link[] };

// removed holds the quiet lines that the person has taken away.
export function sortLinks(links: Link[], removed: ReadonlySet<string>): Sorted {
  const active = links.filter(({ status }) => status === 'active').sort(byName);
  const pending = links.filter(({ status }) => status === 'pending').sort(newestFirst);
  const closed = links.filter(({ closedAt }) => closedAt !== null).sort(newestFirst);
  return {
    toAnswer: pending.filter(({ iAsked }) => !iAsked),
    waiting: pending.filter(({ iAsked }) => iAsked),
    // Only the last thing that happened with somebody counts. When its line is removed, an older one must not come back in its place.
    closed: closed.filter((link, index) => closed.findIndex((other) => samePlace(link, other)) === index && !removed.has(link.id)),
    counsellor: myCounsellor(links),
    mentors: active.filter(({ iAmDevotee, kind }) => iAmDevotee && kind === 'mentor'),
    devotees: active.filter(({ iAmDevotee }) => !iAmDevotee),
  };
}

// Everything that is open between me and one person.
export const between = (links: Link[], person: string) => links.filter((link) => link.person.id === person && (link.status === 'pending' || link.status === 'active'));

// Null as long as it is not known.
export const nameOf = ({ links, people }: { links: Link[] | null; people: Readonly<Record<string, Person | null>> }, id: string) => links?.find(({ person }) => person.id === id)?.person.name ?? people[id]?.name ?? null;

export type Me = { role: Role; hasCounsellor: boolean };

// What I can ask this person. note says which sentence explains why something is missing.
// changing: the person came from "Change my counsellor", the only way to ask a second one.
export function waysToAsk({ role }: Pick<Person, 'role'>, me: Me, changing: boolean): { asks: Ask[]; note: 'hasCounsellor' | 'notACounsellor' | 'notAGuide' | null } {
  // A hidden person is offered everything that I could ask anybody.
  const couldBe = (kind: LinkKind) => role === null || canHelp(role, kind);
  if (changing) return couldBe('counsellor') ? { asks: [{ kind: 'counsellor', iAmDevotee: true }], note: null } : { asks: [], note: 'notACounsellor' };

  const asks: Ask[] = [];
  if (couldBe('counsellor') && !me.hasCounsellor) asks.push({ kind: 'counsellor', iAmDevotee: true });
  if (couldBe('mentor')) asks.push({ kind: 'mentor', iAmDevotee: true });
  if (canHelp(me.role, 'counsellor')) asks.push({ kind: 'counsellor', iAmDevotee: false });
  if (canHelp(me.role, 'mentor')) asks.push({ kind: 'mentor', iAmDevotee: false });
  if (asks.length === 0) return { asks, note: 'notAGuide' };
  return { asks, note: couldBe('counsellor') && me.hasCounsellor ? 'hasCounsellor' : null };
}

// Why I cannot accept a request now. Declining always works.
export function whyNotAccept(link: Link, me: Me): 'role' | 'counsellor' | null {
  if (!link.iAmDevotee) return canHelp(me.role, link.kind) ? null : 'role';
  return link.kind === 'counsellor' && me.hasCounsellor ? 'counsellor' : null;
}

// Whether my mentor can be asked to become my counsellor as well.
export const canBecomeCounsellor = (link: Link, role: Role | null, me: Me, changing: boolean) =>
  link.iAmDevotee && link.kind === 'mentor' && (role === null || role === 'counsellor') && (changing || !me.hasCounsellor);
