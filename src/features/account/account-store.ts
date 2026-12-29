// src/features/account/account-store.ts
// Knows where the person is: signing in, at the start, or at their cards. It opens the right set of cards before any card is shown.
import type { CardStore } from '@/features/card/card-store';

import { AccountProblem, type AccountServer, MESSAGES, NothingStarted, readReturn } from './account-server';
import { tidy } from './limits';
import { DEFAULT_GOAL, type Owners } from './owners';
import type { Profile, StartAnswers } from './types';

export type AccountState =
  // retry: signed in already, but the server could not say yet whether this account is new.
  | { step: 'signIn'; busy: boolean; retry: boolean; problem: string | null }
  | { step: 'start'; account: string }
  // The profile is null when the app has no server.
  | { step: 'ready'; profile: Profile | null };

type Parts = {
  // Null when the app was built without a server.
  server: AccountServer | null;
  owners: Owners;
  openStores: (owner: string) => Pick<CardStore, 'setGoal'>;
  // Shows Google's page. Gives back the address it returned to, or null when the person closed it.
  openBrowser: (address: string) => Promise<string | null>;
  timeZone?: () => string;
  now?: () => Date;
};

const signIn = (change: Partial<Extract<AccountState, { step: 'signIn' }>> = {}): AccountState => ({ step: 'signIn', busy: false, retry: false, problem: null, ...change });

function say(error: unknown): string {
  if (error instanceof AccountProblem) return error.message;
  console.error(error);
  return MESSAGES.failed;
}

export function createAccountStore({ server, owners, openStores, openBrowser, timeZone = () => 'Asia/Kolkata', now = () => new Date() }: Parts) {
  const listeners = new Set<() => void>();
  let state: AccountState = signIn();
  // Android can hand over the same return address twice, from the browser and from the system. The code in it works only once.
  let returned: { address: string; done: Promise<void> } | null = null;
  let leaving = false;

  function set(next: AccountState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function open(owner: string, profile: Profile | null, newGoal?: number) {
    const cards = openStores(owner);
    // The same way as in Settings, so today's card gets the new goal too.
    if (newGoal !== undefined) cards.setGoal(newGoal);
    set({ step: 'ready', profile });
  }

  // A known account opens at once and without internet. Only a new one has to be looked up.
  async function enter(account: string) {
    const known = owners.find(account);
    if (known) return open(known.owner, known.profile);
    set(signIn({ busy: true, retry: true }));
    try {
      const found = await server!.loadProfile(account);
      if (found) open(owners.claim(account, found.profile, found.goals), found.profile);
      else set({ step: 'start', account });
    } catch (error) {
      set(signIn({ retry: true, problem: say(error) }));
    }
  }

  async function finish(address: string) {
    const { code, refused } = readReturn(address)!;
    if (refused) return set(signIn({ problem: MESSAGES.notFinished }));
    if (!code) return set(signIn({ problem: MESSAGES.failed }));
    set(signIn({ busy: true }));
    try {
      await enter(await server!.finishSignIn(code));
    } catch (error) {
      set(signIn({ problem: error instanceof NothingStarted ? null : say(error) }));
    }
  }

  // Any address the app is opened with. While somebody is signed in it changes nothing, wherever it came from.
  async function receive(address: string) {
    if (!server || !readReturn(address) || state.step !== 'signIn' || state.retry) return;
    if (returned?.address !== address) returned = { address, done: finish(address) };
    await returned.done;
  }

  if (!server) open(owners.local(), null);
  else {
    const account = server.signedIn();
    if (account) void enter(account);
    server.onSignedOut(() => {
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
        if (address && readReturn(address)) return await receive(address);
        // The address may have come through the system instead, just before the browser said that it was closed.
        if (returned) await returned.done;
        if (state.step === 'signIn' && state.busy) set(signIn({ problem: MESSAGES.notFinished }));
      } catch (error) {
        set(signIn({ problem: say(error) }));
      }
    },

    async signOut() {
      leaving = true;
      try {
        await server!.signOut();
        returned = null;
        set(signIn());
      } finally {
        leaving = false;
      }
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
      try {
        const isNew = await server!.createProfile(profile, answers.photo, answers.goal, goals, timeZone());
        // Made before, for example when the connection broke just after the server had stored it. What the server has is what counts.
        if (!isNew) await enter(account);
        else open(owners.claim(account, profile, goals), profile, goals.at(-1)?.goal === answers.goal ? undefined : answers.goal);
        return null;
      } catch (error) {
        return say(error);
      }
    },
  };
}

export type AccountStore = ReturnType<typeof createAccountStore>;
