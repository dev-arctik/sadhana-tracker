// src/features/account/account.ts
// Connects the account, the sync, the people around it, the reminder and the update notice to the phone: the browser, the addresses the app is opened with, the internet, and the session that is renewed while the app is open.
import { addEventListener, getLinkingURL } from 'expo-linking';
import { getCalendars } from 'expo-localization';
import { addNetworkStateListener } from 'expo-network';
import { openAuthSessionAsync } from 'expo-web-browser';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { cardStore, closedNotices, openStores, openSyncStore, owners, reminderTable, updates } from '@/features/card/stores';
import { createOthers, type Others } from '@/features/people/others';
import { notificationPhone } from '@/features/reminder/notification-phone';
import { createReminders } from '@/features/reminder/reminders';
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
sync?.pause(updates.getState().verdict === 'must');

// Other people, for as long as somebody is signed in.
export const others: Others | null = server && createOthers(server.client, { closedNotices, onProfile: (person, profile) => account.takeProfile(person, profile), onMissing: (person) => void account.lookIfGone(person) });
export const people = others && others.people;

// Only with an account, because the reminder belongs to it.
export const reminders = createReminders(notificationPhone, reminderTable);

// Whose people are open now. A version that is too old for the server knows nobody else, and only counts the cards that wait.
let open: string | null = null;
const isTooOld = () => updates.getState().verdict === 'must';

function followVersion() {
  sync?.pause(isTooOld());
  if (isTooOld()) others?.stop();
  else if (open) others?.start(open);
}

export const account = createAccountStore({
  server: server && createAccountServer(server),
  owners,
  openStores,
  sync: {
    start: (person) => {
      open = person;
      sync?.start(person, ...openSyncStore());
      reminders.start(person, cardStore);
      if (!isTooOld()) others?.start(person);
    },
    stop: () => {
      open = null;
      sync?.stop();
      reminders.stop();
      others?.stop();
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
  AppState.addEventListener('change', (state) => state === 'active' && others!.refresh());
  addNetworkStateListener(({ isInternetReachable }) => {
    if (sync!.noticeInternet(isInternetReachable === true)) others!.refresh();
  });
}

let wasTooOld = isTooOld();
updates.subscribe(() => {
  if (wasTooOld === isTooOld()) return;
  wasTooOld = isTooOld();
  followVersion();
});
void updates.check();
AppState.addEventListener('change', (state) => {
  if (state !== 'active') return;
  reminders.refresh();
  void updates.check();
});

export const useAccount = () => useSyncExternalStore(account.subscribe, account.getState);
