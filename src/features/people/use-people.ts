// src/features/people/use-people.ts
// What the screens read about other people. Without a server there is nobody, and the screens show their empty state.
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { people, useAccount } from '@/features/account/account';
import type { Role } from '@/features/account/types';

import { NOBODY } from './people-store';
import { type Me, myCounsellor, sortLinks } from './rules';

const never = () => () => {};

export const usePeople = () => useSyncExternalStore(people?.subscribe ?? never, people?.getState ?? (() => NOBODY));

export function useSortedLinks() {
  const { links, closed } = usePeople();
  return useMemo(() => sortLinks(links ?? [], closed), [links, closed]);
}

export function useMyRole(): Role {
  const account = useAccount();
  return account.step === 'ready' ? (account.profile?.role ?? 'devotee') : 'devotee';
}

export function useMe(): Me {
  const { links } = usePeople();
  return { role: useMyRole(), hasCounsellor: myCounsellor(links ?? []) !== null };
}

// Fetches the links again each time the screen is opened.
export function useFreshLinks() {
  useFocusEffect(useCallback(() => void people?.load(), []));
}
