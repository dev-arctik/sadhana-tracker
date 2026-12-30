// src/features/people/words.ts
// What the app says about links, requests and refusals. The words are from docs/ui/people-screens.md.
import { MESSAGES } from '@/features/account/account-server';
import type { Role } from '@/features/account/types';

import type { Reason, Trouble } from './problems';
import type { Ask, Link, LinkKind } from './types';

export const sayTrouble = (trouble: Trouble) => (trouble === 'offline' ? MESSAGES.offline : MESSAGES.serverDown);

const STILL_WORKS = 'Your own card still works, and it stays on this phone until it can be sent.';
export const NO_INTERNET = {
  title: 'No internet',
  guides: `You need internet to see your guides. ${STILL_WORKS}`,
  find: `You need internet to find people. ${STILL_WORKS}`,
  devotees: `You need internet to see your devotees. ${STILL_WORKS}`,
  old: 'No internet. This list may be old.',
};

export const sayDays = (streak: number) => (streak === 1 ? '1 day' : `${streak} days`);

// The second line of a request in the list.
export function sayRequest({ iAmDevotee, iAsked, kind }: Link): string {
  if (iAsked) return iAmDevotee ? `You asked them to be your ${kind}` : `You asked to be their ${kind}`;
  return iAmDevotee ? `Wants to be your ${kind}` : `Wants you to be their ${kind}`;
}

// The same as a sentence with the name, for a page.
export function sayRequestOf(link: Link): string {
  const { iAsked, iAmDevotee, kind, person } = link;
  if (iAsked) return `${sayRequest(link)}.`;
  return iAmDevotee ? `${person.name} wants to be your ${kind}` : `${person.name} wants you to be their ${kind}`;
}

export type ClosedLine = { heading: string; title: string; text: string; find: string | null };

// links are the active ones too, because what is still there decides the words.
export function sayClosed({ status, iAmDevotee, person, kind }: Link, links: Link[]): ClosedLine {
  if (status === 'ended') {
    return {
      heading: 'A link has ended',
      title: `${person.name} ended the link`,
      text: iAmDevotee ? 'They can no longer see your full cards. You can still read the comments between you.' : 'You can no longer see their full cards or the comments between you.',
      find: null,
    };
  }
  const line = { heading: 'Your request', title: `${person.name} did not accept`, find: null };
  if (!iAmDevotee) return { ...line, text: 'You cannot see their full cards.' };
  const guides = links.filter((link) => link.status === 'active' && link.iAmDevotee);
  if (guides.some((link) => link.person.id === person.id)) return { ...line, text: `They are still your ${guides.find((link) => link.person.id === person.id)!.kind}.` };
  const counsellor = guides.find((link) => link.kind === 'counsellor');
  if (kind === 'counsellor' && counsellor) return { ...line, text: `${counsellor.person.name} is still your counsellor.` };
  return { ...line, text: `They cannot see your full cards. You can ask another ${kind}.`, find: `Find a ${kind}` };
}

// What a guide can do, seen from both sides. The second half of the first point is written in bold.
export const POINTS = {
  guide: [['See your full card for every day, also ', 'all days before today'], ['See notes, links and times you hide from others'], ['Write comments on your days']],
  devotee: [['See their full card for every day, also ', 'all days before today'], ['See notes, links and times they hide from others'], ['Write comments on their days']],
};

export const sayAskTitle = ({ kind, iAmDevotee }: Ask, name: string) => (iAmDevotee ? `Ask ${name} to be your ${kind}?` : `Ask to be the ${kind} of ${name}?`);

export const sayAsk = ({ kind, iAmDevotee }: Ask) => (iAmDevotee ? `Ask to be my ${kind}` : `Ask to be their ${kind}`);

// The rows of "What do you want to ask ...?".
export const sayAskRow = ({ kind, iAmDevotee }: Ask) => (iAmDevotee ? `To be my ${kind}` : `To let me be their ${kind}`);

export function sayAskProblem(reason: Reason, { kind, iAmDevotee }: Ask, name: string): string {
  if (reason === 'roleNotAllowed') return iAmDevotee ? `${name} cannot be your ${kind}. Their role has changed. Nothing was sent.` : `Your role has changed, so you cannot be their ${kind} now. Nothing was sent.`;
  if (reason === 'counsellorPlaceTaken') return `${name} already has a counsellor. Only they can change that. You can ask to be their mentor.`;
  if (reason === 'alreadyThere') return 'There is already a request or a link between you two. Look in People.';
  return sayTrouble(reason === 'offline' ? 'offline' : 'down');
}

export const sayAnswerProblem = (reason: Reason) => (reason === 'notOpen' ? 'This request is no longer open.' : sayTrouble(reason === 'offline' ? 'offline' : 'down'));

export const sayEndProblem = (reason: Reason) => (reason === 'notOpen' ? 'This link has already ended.' : sayTrouble(reason === 'offline' ? 'offline' : 'down'));

export function sayRoleProblem(reason: Reason, now: Role, next: Role): string {
  if (reason !== 'endLinksFirst') return sayTrouble(reason === 'offline' ? 'offline' : 'down');
  if (now === 'counsellor' && next === 'mentor') return 'First end the links where you are the counsellor, and cancel your own requests to be one. Then you can change it.';
  return 'First end the links with your devotees, and cancel your own requests that need this role. Then you can change it.';
}

// Name and photo are sent apart from each other. words, photo: which of the two were changed.
export function sayProfileProblem(failed: { name: Reason | null; photo: Reason | null }, changed: { words: boolean; photo: boolean }): string | null {
  const reason = failed.name ?? failed.photo;
  if (reason === null) return null;
  if (changed.words && changed.photo && failed.name === null) return 'Your name is saved, but your photo is not. Please try again.';
  if (changed.words && changed.photo && failed.photo === null) return 'Your photo is saved, but your name is not. Please try again.';
  return sayTrouble(reason === 'offline' ? 'offline' : 'down');
}

export const ROLE_NOTES: Record<Role, string> = {
  mentor: 'You can be a mentor for others. Your devotees are in the tab Devotees.',
  counsellor: 'You can be a counsellor or a mentor for others. Your devotees are in the tab Devotees.',
  devotee: 'You can no longer guide others. The tab Devotees goes away.',
};

export function sayEnd({ iAmDevotee }: Link): string[] {
  const all = ['To link again, one of you sends a new request.', 'They see in People that you ended the link.'];
  return iAmDevotee
    ? ['From now on they cannot see your full cards, not even old days. They also cannot read the comments between you. You still can.', 'What they have already read cannot be taken back.', ...all]
    : ['From now on you cannot see their full cards, not even old days. You also cannot read the comments between you. They still can.', 'They keep all their cards.', ...all];
}

export const guideOf = (kind: LinkKind) => (kind === 'mentor' ? 'Mentor' : 'Counsellor');
