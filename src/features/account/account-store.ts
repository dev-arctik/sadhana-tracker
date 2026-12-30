// src/features/account/account-store.ts
// Knows where the person is: signing in, at the start, or at their cards. It opens the right set of cards before any card is shown.
import type { CardStore } from '@/features/card/card-store';
import { DEFAULT_GOAL } from '@/features/card/limits';
import type { Sync } from '@/features/sync/sync';
import { tidy } from '@/lib/tidy';

import { AccountProblem, type AccountServer, AnswerLost, MESSAGES, readReturn } from './account-server';
import type { Owners } from './owners';
import type { Profile, StartAnswers } from './types';

export type AccountState =
  // retry: signed in already, but the server could not say yet whether this account is new.
  // problem is something to say above the button, also when it is good news.
  | { step: 'signIn'; busy: boolean; retry: boolean; problem: string | null }
  | { step: 'start'; account: string }
  // The profile is null when the app has no server.
  | { step: 'ready'; profile: Profile | null };

type Parts = {
  // Null when the app was built without a server.
  server: AccountServer | null;
  owners: Owners;
  openStores: (owner: string) => Pick<CardStore, 'setGoal'>;
  // Sends and fetches the cards of the open account.
  sync: { start: (account: string) => void } & Pick<Sync, 'stop' | 'left' | 'finish'>;
  // Shows Google's page. Gives back the address it returned to, or null when the person closed it.
  openBrowser: (address: string) => Promise<string | null>;
  timeZone?: () => string;
  now?: () => Date;
};

// Returned when the connection broke during the deletion, so nobody can say yet whether the account still exists.
export const UNKNOWN = 'unknown';

// How long the person waits for the last cards to be sent before the app asks what to do.
const LAST_CARDS = 10000;

const signIn = (change: Partial<Extract<AccountState, { step: 'signIn' }>> = {}): AccountState => ({ step: 'signIn', busy: false, retry: false, problem: null, ...change });

function say(error: unknown): string {
  if (error instanceof AccountProblem) return error.message;
  console.error(error);
  return MESSAGES.failed;
}

export function createAccountStore({ server, owners, openStores, sync, openBrowser, timeZone = () => 'Asia/Kolkata', now = () => new Date() }: Parts) {
  const listeners = new Set<() => void>();
  let state: AccountState = signIn();
  // Android can hand over the same return address twice, from the browser and from the system. The code in it works only once.
  let returned: { code: string; done: Promise<void> } | null = null;
  let leaving = false;

  function set(next: AccountState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  // Without an account, the cards of a phone without a server are opened.
  function open(account: string | null, owner: string, profile: Profile | null, newGoal?: number) {
    const cards = openStores(owner);
    // The same way as in Settings, so today's card gets the new goal too.
    if (newGoal !== undefined) cards.setGoal(newGoal);
    if (account) sync.start(account);
    set({ step: 'ready', profile });
  }

  // A known account opens at once and without internet. Only a new one has to be looked up.
  async function enter(account: string) {
    const known = owners.find(account);
    if (known) return open(account, known.owner, known.profile);
    set(signIn({ busy: true, retry: true }));
    try {
      const found = await server!.loadAccount(account);
      if (found) {
        // The answers are still here when the server made the account but its answer was lost. Then the goal is the one just chosen, and today's card needs it too.
        const chosen = owners.readAnswers(account)?.goal;
        open(account, owners.claim(account, found.profile, found.goals, found.cards), found.profile, found.goals.at(-1)?.goal === chosen ? chosen : undefined);
      } else set({ step: 'start', account });
    } catch (error) {
      set(signIn({ retry: true, problem: say(error) }));
    }
  }

  async function finish(code: string) {
    set(signIn({ busy: true }));
    try {
      await enter(await server!.finishSignIn(code));
    } catch (error) {
      set(signIn({ problem: say(error) }));
    }
  }

  // Any address the app is opened with. It changes nothing while somebody is signed in or nobody is signing in, wherever it came from.
  async function receive(address: string) {
    const back = readReturn(address);
    if (!server || !back || state.step !== 'signIn' || state.retry) return;
    const { code, refused } = back;
    if (code === null || returned?.code !== code) {
      if (!server.isSigningIn()) return;
      if (code === null) return set(signIn({ problem: refused ? MESSAGES.notFinished : MESSAGES.failed }));
      returned = { code, done: finish(code) };
    }
    await returned!.done;
  }

  // Removes an account that the server has deleted from this phone.
  async function forget(account: string, message: string) {
    leaving = true;
    sync.stop();
    // The cards must not be on the screen any more when they go.
    set(signIn({ busy: true }));
    try {
      owners.forget(account);
    } catch (error) {
      console.error(error);
    }
    try {
      await server!.signOut();
    } finally {
      leaving = false;
      set(signIn({ problem: message }));
    }
  }

  if (!server) open(null, owners.local(), null);
  else {
    const account = server.signedIn();
    if (account) void enter(account);
    server.onSignedOut(() => {
      sync.stop();
      if (!leaving && (state.step !== 'signIn' || state.retry)) set(signIn({ problem: MESSAGES.ended }));
    });
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getState: () => state,

    receive,

    async signIn() {
      if (state.step !== 'signIn' || state.busy) return;
      const account = state.retry ? server!.signedIn() : null;
      if (account) return enter(account);
      set(signIn({ busy: true }));
      try {
        const address = await openBrowser(await server!.startSignIn());
        if (address) await receive(address);
        // The address may have come through the system instead, just before the browser said that it was closed.
        await returned?.done;
        // Whatever came back, the button must not stay busy.
        if (state.step === 'signIn' && state.busy) set(signIn({ problem: MESSAGES.notFinished }));
      } catch (error) {
        set(signIn({ problem: say(error) }));
      }
    },

    // The own profile, fresh from the server.
    takeProfile(account: string, profile: Profile) {
      if (state.step !== 'ready' || !state.profile || server?.signedIn() !== account) return;
      const { name, templeOrCity, role } = state.profile;
      if (name === profile.name && templeOrCity === profile.templeOrCity && role === profile.role) return;
      owners.keepProfile(account, profile);
      set({ step: 'ready', profile });
    },

    // What is only on this phone.
    left: () => sync.left(),

    // Tries to send it, and returns what is left after that.
    lastCards: () => sync.finish(LAST_CARDS),

    // Takes the sent cards of this account off the phone and hides the others until the next sign-in.
    async signOut() {
      const account = server!.signedIn();
      leaving = true;
      sync.stop();
      // The cards must not be on the screen any more when they go.
      set(signIn({ busy: true }));
      try {
        // First the cards. If Android closes the app right here, the account is still signed in and fetches them again.
        if (account) owners.leave(account);
      } catch (error) {
        // A full phone must not keep anybody signed in.
        console.error(error);
      }
      try {
        await server!.signOut();
      } finally {
        leaving = false;
        set(signIn());
      }
    },

    // Deletes the account, first on the server and then on this phone. Returns the message to show, UNKNOWN when nobody knows yet, or null when it is done.
    async deleteAccount(): Promise<string | null> {
      const account = server!.signedIn();
      if (state.step !== 'ready' || !account) return null;
      try {
        await server!.deleteAccount();
      } catch (error) {
        return error instanceof AnswerLost ? UNKNOWN : `${say(error)} ${MESSAGES.nothingDeleted}`;
      }
      await forget(account, MESSAGES.deleted);
      return null;
    },

    // Asks the server what has become of a deletion whose answer was lost.
    async checkDeleted(): Promise<string | null> {
      const account = server!.signedIn();
      if (state.step !== 'ready' || !account) return null;
      try {
        if (!(await server!.isGone())) return `${MESSAGES.nothingDeleted} Please try again.`;
      } catch {
        return UNKNOWN;
      }
      await forget(account, MESSAGES.deleted);
      return null;
    },

    // The server has no profile for this account. It may have been deleted on another phone, but only a clear answer removes anything here.
    async lookIfGone(account: string) {
      const isGone = await server!.isGone().catch(() => false);
      if (isGone && state.step === 'ready' && !leaving && server!.signedIn() === account) await forget(account, MESSAGES.gone);
    },

    // What the start begins with: the answers from before, or the goal that this phone already has.
    startAnswers(account: string): StartAnswers {
      return owners.readAnswers(account) ?? { step: 1, name: '', templeOrCity: '', photo: null, role: 'devotee', goal: owners.waiting(account).goals.at(-1)?.goal ?? DEFAULT_GOAL };
    },

    keepAnswers: owners.keepAnswers,

    // Cards that were made on this phone before anyone signed in.
    cardsWaiting: (account: string) => owners.waiting(account).cards,

    // The last step of the start. Returns the message to show, or null when the first card is open.
    async finishStart(answers: StartAnswers): Promise<string | null> {
      if (state.step !== 'start') return null;
      const { account } = state;
      const profile = { name: tidy(answers.name), templeOrCity: tidy(answers.templeOrCity) || null, role: answers.role };
      const { goals } = owners.waiting(account);
      owners.keepAnswers(account, answers);
      try {
        const isNew = await server!.createProfile(profile, answers.photo, answers.goal, goals, timeZone());
        // Made before, for example when the connection broke just after the server had stored it. What the server has is what counts.
        if (!isNew) await enter(account);
        else open(account, owners.claim(account, profile, goals), profile, goals.at(-1)?.goal === answers.goal ? undefined : answers.goal);
        return null;
      } catch (error) {
        return say(error);
      }
    },
  };
}

export type AccountStore = ReturnType<typeof createAccountStore>;
