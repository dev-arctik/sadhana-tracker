// src/features/account/account.ts
// Connects the account, the sync and the people around it to the phone: the browser, the addresses the app is opened with, the internet, and the session that is renewed while the app is open.
import { addEventListener, getLinkingURL } from 'expo-linking';
import { getCalendars } from 'expo-localization';
import { addNetworkStateListener } from 'expo-network';
import { openAuthSessionAsync } from 'expo-web-browser';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { closedNotices, openStores, openSyncStore, owners } from '@/features/card/stores';
import { createPeopleServer } from '@/features/people/people-server';
import { createPeople, type People } from '@/features/people/people-store';
import { createSync, NOTHING_LEFT, type Sync } from '@/features/sync/sync';
import { createSyncServer } from '@/features/sync/sync-server';
import { server } from '@/lib/server';

import { AccountProblem, createAccountServer, MESSAGES, RETURN_ADDRESS } from './account-server';
import { createAccountStore } from './account-store';

async function openBrowser(address: string): Promise<string | null> {
  try {
    const result = await openAuthSessionAsync(address, RETURN_ADDRESS);
    return result.type === 'success' ? result.url : null;
  } catch (error) {
    console.error(error);
    throw new AccountProblem(MESSAGES.noBrowser);
  }
}

// Some phones still use the old name of the Indian time zone, which not every server knows.
const timeZone = () => (getCalendars()[0].timeZone ?? 'Asia/Kolkata').replace('Asia/Calcutta', 'Asia/Kolkata');

// Null when the app was built without a server. Then the cards stay on this phone.
export const sync: Sync | null = server && createSync(createSyncServer(server.client), timeZone);

// Other people, for as long as somebody is signed in.
export const people: People | null = server && createPeople(createPeopleServer(server.client), { closedNotices, onProfile: (person, profile) => account.takeProfile(person, profile) });

export const account = createAccountStore({
  server: server && createAccountServer(server),
  owners,
  openStores,
  sync: {
    start: (person) => {
      sync?.start(person, ...openSyncStore());
      people?.start(person);
    },
    stop: () => {
      sync?.stop();
      people?.stop();
    },
    left: () => sync?.left() ?? NOTHING_LEFT,
    finish: async (patience) => (await sync?.finish(patience)) ?? NOTHING_LEFT,
  },
  openBrowser,
  timeZone,
});

if (server) {
  const { auth } = server.client;
  // Android may close the app while the browser is open. Then the return address starts it again and comes in here.
  // React Native itself loses such an address when Android still had the app in its list of recent apps, so this one is kept by expo-linking.
  addEventListener('url', ({ url }) => account.receive(url));
  const openedWith = getLinkingURL();
  if (openedWith) void account.receive(openedWith);
  // In the background Android stops the timer that renews the session, so it starts again each time the app is opened.
  AppState.addEventListener('change', (state) => (state === 'active' ? auth.startAutoRefresh() : auth.stopAutoRefresh()));
  // Leaving the app also counts, because an edit of the last seconds may not have been sent yet.
  AppState.addEventListener('change', () => void sync!.wake());
  AppState.addEventListener('change', (state) => state === 'active' && void people!.load());
  addNetworkStateListener(({ isInternetReachable }) => {
    if (sync!.noticeInternet(isInternetReachable === true)) void people!.load();
  });
}

export const useAccount = () => useSyncExternalStore(account.subscribe, account.getState);
