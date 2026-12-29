// src/features/account/account.ts
// Connects the account to the phone: the browser, the addresses the app is opened with, and the session that is renewed while the app is open.
import { addEventListener, getLinkingURL } from 'expo-linking';
import { getCalendars } from 'expo-localization';
import { openAuthSessionAsync } from 'expo-web-browser';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { openStores, owners } from '@/features/card/stores';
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

export const account = createAccountStore({
  server: server && createAccountServer(server),
  owners,
  openStores,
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
}

export const useAccount = () => useSyncExternalStore(account.subscribe, account.getState);
