// src/features/account/account-server.ts
// Everything the account needs from Supabase: signing in, the profile and signing out. Each failure is turned into a sentence the person can act on.
import type { AuthError } from '@supabase/supabase-js';

import { createSyncServer, SyncProblem } from '@/features/sync/sync-server';
import type { ServerCard } from '@/features/sync/types';
import type { Server } from '@/lib/connect';

import type { Goal, Profile, Role } from './types';

// The address Google's page leads back to. It must also be in the list of allowed addresses in Supabase.
export const RETURN_ADDRESS = 'sadhana://auth-callback';

export const MESSAGES = {
  offline: 'There is no internet. Connect your phone and try again.',
  serverDown: 'This does not work right now, and it is not your fault. Please try again in a few minutes.',
  notFinished: 'You did not finish signing in. Touch the button to try again.',
  tooLate: 'This sign-in took too long or was already used. Please try again.',
  failed: 'Signing in did not work. Please try again.',
  ended: 'Please sign in again to go on. Your cards are still on this phone.',
  wrongDate: 'The date on this phone is ahead. Correct it in the phone’s settings and try again.',
  noBrowser: 'No web browser was found on this phone. Turn on a browser, such as Chrome, and try again.',
  notStored: 'Your phone could not keep you signed in. Restart the phone and try again.',
  deleted: 'Your account is deleted. Your cards are removed from this phone too.',
  gone: 'This account does not exist any more.',
  nothingDeleted: 'Nothing was deleted.',
};

// Its message is written for the person using the app.
export class AccountProblem extends Error {}

// The server was asked to delete the account, and nobody knows yet whether it did.
export class AnswerLost extends Error {}

// Reads the address the browser came back with. Null means that it is some other address.
// Only a one-time code counts. An address that brings a ready session could sign a person in to a stranger's account.
export function readReturn(address: string): { code: string | null; refused: boolean } | null {
  const [place, query = ''] = address.split('#')[0].split('?');
  if (place.replace(/\/$/, '') !== RETURN_ADDRESS) return null;
  const values = new URLSearchParams(query);
  return { code: values.get('code'), refused: values.get('error') === 'access_denied' };
}

export function createAccountServer({ client, url, key, storage, storageKey, fetch: ask }: Server) {
  // Only what should never happen is logged. No internet, an old code or an address from elsewhere is part of normal use.
  function sayAuth(error: AuthError): Error {
    if (error.name === 'AuthRetryableFetchError') return new AccountProblem(error.status ? MESSAGES.serverDown : MESSAGES.offline);
    if (['flow_state_not_found', 'flow_state_expired', 'bad_code_verifier'].includes(error.code ?? '')) return new AccountProblem(MESSAGES.tooLate);
    console.error(error);
    return new AccountProblem(MESSAGES.failed);
  }

  // Supabase answers a lost connection with status 0.
  function sayData({ status, error }: { status: number; error: unknown }): Error {
    if (status === 0) return new AccountProblem(MESSAGES.offline);
    console.error(error);
    return new AccountProblem(MESSAGES.serverDown);
  }

  const { goals: loadGoals, cards: loadCards } = createSyncServer(client);

  // Asked before the browser opens. The browser's own error page would leave the person stranded outside the app.
  async function mustAnswer() {
    const answer = await ask(`${url}/auth/v1/health`, { headers: { apikey: key } }).catch(() => null);
    if (!answer) throw new AccountProblem(MESSAGES.offline);
    if (answer.status !== 200) throw new AccountProblem(MESSAGES.serverDown);
  }

  // The sign-out that the library may still be busy with. At its end it throws away the session and the secret of a sign-in, also new ones.
  let signingOut: Promise<unknown> = Promise.resolve();

  return {
    // Whoever is signed in, read from the phone itself. Asking the library would need internet once the session is an hour old.
    signedIn(): string | null {
      try {
        return JSON.parse(storage.getItem(storageKey) ?? 'null')?.user?.id ?? null;
      } catch {
        return null;
      }
    },

    // The address of Google's page. It lets the person choose an account each time, because a phone can be shared.
    async startSignIn(): Promise<string> {
      await mustAnswer();
      await signingOut;
      const { data, error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: RETURN_ADDRESS, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
      });
      if (error) throw sayAuth(error);
      // Without the hash, another app that listens to the same return address could finish the sign-in in our place.
      if (new URLSearchParams(data.url!.split('?')[1]).get('code_challenge_method')?.toLowerCase() !== 's256') throw new Error('The sign-in is not protected.');
      return data.url!;
    },

    // Whether a sign-in was started on this phone and has not come to an end. The library keeps its secret until then, also when Android closes the app.
    isSigningIn: () => storage.getItem(`${storageKey}-code-verifier`) !== null,

    async finishSignIn(code: string): Promise<string> {
      let result;
      try {
        result = await client.auth.exchangeCodeForSession(code);
      } catch (error) {
        // Everything the server can say comes back as a result, so this is the phone's storage.
        console.error(error);
        throw new AccountProblem(MESSAGES.notStored);
      }
      if (result.error) throw sayAuth(result.error);
      return result.data.user.id;
    },

    // The profile with all goals and cards. Null when this account has not finished the start on any phone.
    async loadAccount(account: string): Promise<{ profile: Profile; goals: Goal[]; cards: ServerCard[] } | null> {
      const profile = await client.from('profiles').select('display_name, temple_or_city, role').eq('id', account).maybeSingle();
      if (profile.error) throw sayData(profile);
      if (!profile.data) return null;
      const { display_name, temple_or_city, role } = profile.data;
      try {
        const goals = await loadGoals(account);
        const cards: ServerCard[] = [];
        for await (const part of loadCards(account, null)) cards.push(...part);
        return { profile: { name: display_name, templeOrCity: temple_or_city, role: role as Role }, goals, cards };
      } catch (error) {
        if (!(error instanceof SyncProblem)) throw error;
        throw new AccountProblem(error.trouble === 'offline' ? MESSAGES.offline : MESSAGES.serverDown);
      }
    },

    // Makes the account with everything from the start in one step, so there is never half an account. False when it was made before.
    // The chosen goal counts from today. The goals this phone already had come along, or older days would be judged by the new one.
    async createProfile({ name, templeOrCity, role }: Profile, photo: string | null, goal: number, pastGoals: Goal[], timeZone: string): Promise<boolean> {
      const result = await client.rpc('create_profile', {
        p_name: name,
        p_role: role,
        p_goal: goal,
        p_time_zone: timeZone,
        p_temple_or_city: templeOrCity,
        p_past_goals: pastGoals.map((past) => ({ starts_on: past.startsOn, goal: past.goal })),
        p_photo: photo,
      });
      if (result.error?.code === '23505') return false;
      if (result.error?.message === 'date_in_future') throw new AccountProblem(MESSAGES.wrongDate);
      if (result.error) throw sayData(result);
      return true;
    },

    // The person is signed out on this phone whatever happens. Telling the server is tried for a moment only, because there may be no internet.
    async signOut() {
      let timer;
      signingOut = client.auth.signOut({ scope: 'local' }).catch(console.error);
      await Promise.race([signingOut, new Promise((resolve) => (timer = setTimeout(resolve, 3000)))]);
      clearTimeout(timer);
      await storage.removeItem(storageKey);
    },

    // Whether the server clearly says that the account of this session does not exist any more. A failed connection is thrown and never counts as yes.
    async isGone(): Promise<boolean> {
      const { error } = await client.auth.getUser();
      if (!error) return false;
      if (error.code === 'user_not_found') return true;
      throw sayAuth(error);
    },

    // Removes the account with everything in it. When the answer is lost or is an error, isGone tells what has happened.
    async deleteAccount(): Promise<void> {
      await mustAnswer();
      const result = await client.rpc('delete_my_account');
      if (!result.error) return;
      const isGone = await this.isGone().catch(() => {
        throw new AnswerLost();
      });
      if (!isGone) throw sayData(result);
    },

    // Called when the session is gone, also when the server refused to renew it.
    onSignedOut(listener: () => void) {
      client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') listener();
      });
    },
  };
}

export type AccountServer = ReturnType<typeof createAccountServer>;
