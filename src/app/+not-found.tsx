// src/app/+not-found.tsx
// An address that leads nowhere changes nothing, or opens the first screen when the app was closed.
// Without this file the framework shows a page of its own, which is made for developers and lists the files of the app.
import { type Href, useFocusEffect, useRouter } from 'expo-router';

import { useAccount } from '@/features/account/account';
import type { AccountState } from '@/features/account/account-store';

// Only one of them is open at a time. The router refuses to go to the others, and then this empty page would stay.
const FIRST: Record<AccountState['step'], Href> = { ready: '/', start: '/start', signIn: '/sign-in' };

export default function NotFoundScreen() {
  const router = useRouter();
  const { step } = useAccount();

  useFocusEffect(() => {
    // Going back keeps what is being typed on the screen below.
    if (router.canGoBack()) router.back();
    else router.replace(FIRST[step]);
  });

  return null;
}
