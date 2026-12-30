// src/features/people/people-store.ts
// Keeps what the app knows about other people while somebody is signed in: links, photos, found people. It lives in memory only and is emptied at the sign-out.
// Every answer is checked against the account that asked for it, so a late one can never show up for the next person.
import type { Profile, Role } from '@/features/account/types';
import type { SharingChange } from '@/features/sharing/server-names';
import type { Sharing } from '@/features/sharing/types';
import { letters } from '@/lib/letters';
import { createMemory } from '@/lib/memory';
import { tidy } from '@/lib/tidy';

import type { ClosedNotices } from './closed-notices';
import type { PeopleServer } from './people-server';
import { PeopleProblem, type Reason, reasonOf, type Trouble, troubleOf } from './problems';
import { nameOf } from './rules';
import type { Ask, Link, Person } from './types';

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
  // My own profile, and what others can see of me. Null as long as it is not known.
  me: (Profile & { sharing: Sharing }) | null;
  // Null when I have none, and undefined until it was fetched for the page My profile.
  myPhoto: string | null | undefined;
  // By person. Base64, as the server sends it.
  photos: Readonly<Record<string, string>>;
  // Null for somebody whose account does not exist any more.
  people: Readonly<Record<string, Person | null>>;
  // Quiet lines that were removed, and OFFER.
  closed: ReadonlySet<string>;
  search: Search;
};

// The offer on Today to find a guide.
export const OFFER = 'find-a-guide';

const NO_SEARCH: Search = { busy: false, found: null, trouble: null };
export const NOBODY: PeopleState = { links: null, busy: false, trouble: null, me: null, myPhoto: undefined, photos: {}, people: {}, closed: new Set(), search: NO_SEARCH };

// The server gives no more than this for one search.
export const MOST_FOUND = 20;
export const LEAST_LETTERS = 2;

// A pause in typing, so not every letter becomes a question to the server.
const PAUSE = 300;

type Parts = { closedNotices: (account: string) => ClosedNotices; onProfile: (account: string, profile: Profile) => void; onMissing?: (account: string) => void; pause?: number };

type Job = { account: string; closed: ClosedNotices; begun: number; shown: number };

export function createPeople(server: PeopleServer, { closedNotices, onProfile, onMissing, pause = PAUSE }: Parts) {
  const { subscribe, getState, set } = createMemory(NOBODY);
  let job: Job | null = null;
  let searches = 0;
  let typing: ReturnType<typeof setTimeout> | undefined;

  // Somebody who was asked for and has no photo in the answer has none any more, or is hidden now.
  function takePhotos(people: string[], photos: Record<string, string>) {
    const others = Object.entries(getState().photos).filter(([person]) => !people.includes(person));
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
      // An account that is open here always had a profile.
      if (!me) {
        onMissing?.(mine.account);
        throw new PeopleProblem('down');
      }
      mine.shown = turn;
      onProfile(mine.account, me.profile);
      set({ links, me: { ...me.profile, sharing: me.sharing }, trouble: null, busy: turn < mine.begun });
      // Whoever has had a guide or a request knows how it works.
      if (links.length > 0 && !getState().closed.has(OFFER)) close(mine, OFFER);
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

  // The photo is asked for and waited for in every case, so a hidden person takes as long as any other.
  async function fetchPerson(id: string) {
    const mine = job;
    const [person, photos] = await Promise.all([server.person(id), server.photos([id])]);
    if (job !== mine) return;
    takePhotos([id], photos);
    set({ people: { ...getState().people, [id]: person } });
  }

  // Fetches what a person's page shows. Null when it worked.
  async function loadPerson(id: string): Promise<Trouble | null> {
    try {
      if (job) await fetchPerson(id);
      return null;
    } catch (error) {
      return troubleOf(error);
    }
  }

  const find = (id: string) => getState().links?.find((link) => link.id === id);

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
    subscribe,
    getState,

    start(account: string) {
      const closed = closedNotices(account);
      job = { account, closed, begun: 0, shown: 0 };
      stopSearch();
      set({ ...NOBODY, closed: closed.all() });
      void load();
    },

    // Forgets everybody at once.
    stop() {
      job = null;
      stopSearch();
      set(NOBODY);
    },

    load,

    loadPerson,

    // Makes sure that the names of these people are there, for example of somebody whose link ended long ago. Throws when that does not work.
    async know(ids: string[]) {
      const missing = [...new Set(ids)].filter((id) => nameOf(getState(), id) === null);
      await Promise.all(missing.map(fetchPerson));
    },

    // Called with every change of the typed text.
    search(text: string) {
      const mine = job;
      stopSearch();
      if (!mine) return;
      const wanted = tidy(text);
      if (letters(wanted) < LEAST_LETTERS) return set({ search: NO_SEARCH });
      const turn = searches;
      set({ search: { ...getState().search, busy: true, trouble: null } });
      typing = setTimeout(() => void look(mine, wanted, turn), pause);
    },

    // A person who was found opens with what the list has shown already.
    remember: (person: Person) => set({ people: { ...getState().people, [person.id]: person } }),

    ask: (person: string, ask: Ask) =>
      act(
        () => server.ask(person, ask),
        () => getState().links!.some((link) => link.person.id === person && link.kind === ask.kind && link.iAmDevotee === ask.iAmDevotee && (link.status === 'active' || (link.status === 'pending' && link.iAsked))),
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

    // For the page My profile, which shows only what the server has just said.
    async loadMe(): Promise<Trouble | null> {
      const mine = job;
      if (!mine) return null;
      try {
        const [photos] = await Promise.all([server.photos([mine.account]), load()]);
        if (job !== mine) return null;
        set({ myPhoto: photos[mine.account] ?? null });
        return getState().trouble;
      } catch (error) {
        return troubleOf(error);
      }
    },

    // Name and photo go one after the other and can fail apart from each other. photo is missing when it was not changed.
    async saveProfile(profile: Pick<Profile, 'name' | 'templeOrCity'>, photo?: string | null): Promise<{ name: Reason | null; photo: Reason | null }> {
      const mine = job;
      const before = getState().me;
      const isDone = () => getState().me?.name === profile.name && getState().me?.templeOrCity === profile.templeOrCity;
      const name = !mine || (before && isDone()) ? null : await act(() => server.saveProfile(mine.account, profile), isDone);
      if (!mine || photo === undefined) return { name, photo: null };
      const failed = await act(() => server.setPhoto(photo), () => false);
      if (job === mine && failed === null) set({ myPhoto: photo });
      return { name, photo: failed };
    },

    share(change: SharingChange) {
      const mine = job;
      const holds = ({ isVisible, ticks }: Sharing) =>
        (change.isVisible === undefined || change.isVisible === isVisible) && Object.entries(change.ticks ?? {}).every(([item, on]) => ticks[item as keyof Sharing['ticks']] === on);
      return act(
        async () => {
          if (mine) await server.share(mine.account, change);
        },
        () => holds(getState().me!.sharing),
      );
    },

    changeRole: (role: Role) =>
      act(
        () => server.changeRole(role),
        () => getState().me?.role === role,
      ),

    closeNotice(notice: string) {
      if (job) close(job, notice);
    },
  };
}

export type People = ReturnType<typeof createPeople>;
