// src/features/people/people-store.ts
// Keeps what the app knows about other people while somebody is signed in: links, photos, found people. It lives in memory only and is emptied at the sign-out.
// Every answer is checked against the account that asked for it, so a late one can never show up for the next person.
import type { Profile, Role } from '@/features/account/types';
import { letters } from '@/lib/letters';
import { tidy } from '@/lib/tidy';

import type { ClosedNotices } from './closed-notices';
import { PeopleProblem, type PeopleServer, type Reason } from './people-server';
import type { Ask, Link, Person } from './types';

export type Trouble = Extract<Reason, 'offline' | 'down'>;

export type Search = {
  busy: boolean;
  // The last answer. It stays while the next one is on its way.
  found: { text: string; people: Person[] } | null;
  trouble: Trouble | null;
};

export type PeopleState = {
  // Null until the server has answered once.
  links: Link[] | null;
  busy: boolean;
  trouble: Trouble | null;
  // My own role, and whether others can see my profile. Null as long as it is not known.
  me: { role: Role; isVisible: boolean } | null;
  // By person. Base64, as the server sends it.
  photos: Readonly<Record<string, string>>;
  // Null for somebody whose account does not exist any more.
  people: Readonly<Record<string, Person | null>>;
  // The mala streaks of my devotees.
  streaks: Readonly<Record<string, number | null>>;
  // Quiet lines that were removed, and OFFER.
  closed: ReadonlySet<string>;
  search: Search;
};

// The offer on Today to find a guide.
export const OFFER = 'find-a-guide';

const NO_SEARCH: Search = { busy: false, found: null, trouble: null };
export const NOBODY: PeopleState = { links: null, busy: false, trouble: null, me: null, photos: {}, people: {}, streaks: {}, closed: new Set(), search: NO_SEARCH };

// The server gives no more than this for one search.
export const MOST_FOUND = 20;
export const LEAST_LETTERS = 2;

// A pause in typing, so not every letter becomes a question to the server.
const PAUSE = 300;

type Parts = { closedNotices: (account: string) => ClosedNotices; onProfile: (account: string, profile: Profile) => void; pause?: number };

type Job = { account: string; closed: ClosedNotices; begun: number; shown: number };

function reasonOf(error: unknown): Reason {
  if (error instanceof PeopleProblem) return error.reason;
  console.error(error);
  return 'down';
}

const troubleOf = (error: unknown): Trouble => (reasonOf(error) === 'offline' ? 'offline' : 'down');

export function createPeople(server: PeopleServer, { closedNotices, onProfile, pause = PAUSE }: Parts) {
  const listeners = new Set<() => void>();
  let state = NOBODY;
  let job: Job | null = null;
  let searches = 0;
  let typing: ReturnType<typeof setTimeout> | undefined;

  function set(change: Partial<PeopleState>) {
    state = { ...state, ...change };
    listeners.forEach((listener) => listener());
  }

  // Somebody who was asked for and has no photo in the answer has none any more, or is hidden now.
  function takePhotos(people: string[], photos: Record<string, string>) {
    const others = Object.entries(state.photos).filter(([person]) => !people.includes(person));
    set({ photos: { ...Object.fromEntries(others), ...photos } });
  }

  // A missing photo is not worth a message, the letters of the name stand in its place.
  async function loadPhotos(mine: Job, people: string[], isWanted = () => true) {
    if (people.length === 0) return;
    const photos = await server.photos(people).catch((error) => void reasonOf(error));
    if (photos && job === mine && isWanted()) takePhotos(people, photos);
  }

  function close(mine: Job, notice: string) {
    mine.closed.add(notice);
    set({ closed: mine.closed.all() });
  }

  // Returns whether the links are fresh now.
  async function load(): Promise<boolean> {
    const mine = job;
    if (!mine) return false;
    const turn = ++mine.begun;
    set({ busy: true });
    try {
      const [links, me] = await Promise.all([server.links(), server.me(mine.account)]);
      // An answer that was asked for earlier can come later. It must not replace a newer one.
      if (job !== mine || turn <= mine.shown) return job === mine;
      mine.shown = turn;
      onProfile(mine.account, me.profile);
      set({ links, me: { role: me.profile.role, isVisible: me.isVisible }, trouble: null, busy: turn < mine.begun });
      // Whoever has had a guide or a request knows how it works.
      if (links.length > 0 && !state.closed.has(OFFER)) close(mine, OFFER);
      const open = links.filter(({ status }) => status === 'pending' || status === 'active').map(({ person }) => person.id);
      void loadPhotos(mine, [...new Set(open)]);
      return true;
    } catch (error) {
      const trouble = troubleOf(error);
      if (job === mine && turn === mine.begun) set({ busy: false, trouble });
      return false;
    }
  }

  // Does something on the server and fetches the links again. Returns why it did not work, or null.
  // When the connection broke, the server may have done it all the same. isDone looks for that, so the person is not told something untrue.
  async function act(work: () => Promise<unknown>, isDone: () => boolean): Promise<Reason | null> {
    const mine = job;
    if (!mine) return 'down';
    let reason: Reason | null = null;
    try {
      await work();
    } catch (error) {
      reason = reasonOf(error);
    }
    if (job !== mine) return null;
    const isFresh = await load();
    const isUnsure = reason === 'offline' || reason === 'down';
    return isUnsure && isFresh && isDone() ? null : reason;
  }

  const find = (id: string) => state.links?.find((link) => link.id === id);

  async function look(mine: Job, text: string, turn: number) {
    // A new account counts as a new turn too.
    const isWanted = () => turn === searches;
    try {
      const people = await server.search(text);
      if (!isWanted()) return;
      set({ search: { busy: false, found: { text, people }, trouble: null } });
      await loadPhotos(mine, people.map(({ id }) => id), isWanted);
    } catch (error) {
      const trouble = troubleOf(error);
      if (isWanted()) set({ search: { busy: false, found: null, trouble } });
    }
  }

  function stopSearch() {
    clearTimeout(typing);
    searches++;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getState: () => state,

    start(account: string) {
      const closed = closedNotices(account);
      job = { account, closed, begun: 0, shown: 0 };
      stopSearch();
      state = NOBODY;
      set({ closed: closed.all() });
      void load();
    },

    // Forgets everybody at once.
    stop() {
      job = null;
      stopSearch();
      set(NOBODY);
    },

    load,

    // Fetches what a person's page shows. Null when it worked.
    // The photo is asked for and waited for in every case, so a hidden person takes as long as any other.
    async loadPerson(id: string): Promise<Trouble | null> {
      const mine = job;
      if (!mine) return null;
      try {
        const [person, photos] = await Promise.all([server.person(id), server.photos([id])]);
        if (job !== mine) return null;
        takePhotos([id], photos);
        set({ people: { ...state.people, [id]: person } });
        return null;
      } catch (error) {
        return troubleOf(error);
      }
    },

    // Without a streak nothing is shown, so a failure needs no words.
    async loadStreak(person: string) {
      const mine = job;
      const streak = await server.streak(person).catch((error) => void reasonOf(error));
      if (job === mine && mine && streak !== undefined) set({ streaks: { ...state.streaks, [person]: streak } });
    },

    // Called with every change of the typed text.
    search(text: string) {
      const mine = job;
      stopSearch();
      if (!mine) return;
      const wanted = tidy(text);
      if (letters(wanted) < LEAST_LETTERS) return set({ search: NO_SEARCH });
      const turn = searches;
      set({ search: { ...state.search, busy: true, trouble: null } });
      typing = setTimeout(() => void look(mine, wanted, turn), pause);
    },

    // A person who was found opens with what the list has shown already.
    remember: (person: Person) => set({ people: { ...state.people, [person.id]: person } }),

    ask: (person: string, ask: Ask) =>
      act(
        () => server.ask(person, ask),
        () => state.links!.some((link) => link.person.id === person && link.kind === ask.kind && link.iAmDevotee === ask.iAmDevotee && (link.status === 'active' || (link.status === 'pending' && link.iAsked))),
      ),

    answer: (link: string, accept: boolean) =>
      act(
        () => server.answer(link, accept),
        () => (accept ? find(link)?.status === 'active' : find(link) === undefined),
      ),

    end: (link: string) =>
      act(
        () => server.end(link),
        () => find(link) === undefined,
      ),

    changeRole: (role: Role) =>
      act(
        () => server.changeRole(role),
        () => state.me?.role === role,
      ),

    closeNotice(notice: string) {
      if (job) close(job, notice);
    },
  };
}

export type People = ReturnType<typeof createPeople>;
