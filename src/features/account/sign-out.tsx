// src/features/account/sign-out.tsx
// The windows of signing out. The last cards are sent first, and what cannot be sent is deleted only after a clear yes.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';

import { useDrafts } from '@/features/card/use-draft';
import type { Left } from '@/features/sync/sync';
import { AppWindow } from '@/ui/app-window';

import { account } from './account';

const sayLeft = ({ cards, goals }: Left) =>
  cards === 0 ? 'Your daily goal was changed' : `${cards === 1 ? '1 day' : `${cards} days`}${goals > 0 ? ' and your new daily goal' : ''}`;

export function SignOutWindow({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'ask' | 'send' | Left>('ask');
  const hasDrafts = useDrafts().length > 0;
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const leave = () => {
    onClose();
    account.signOut().catch(console.error);
  };

  async function send() {
    setStep('send');
    const left = await account.lastCards();
    // The person may have changed their mind while the cards were on their way.
    if (!open.current) return;
    if (left.cards + left.goals === 0) leave();
    else setStep(left);
  }

  // Each step is a window of its own (key). It ignores taps for a moment, so a double tap on "Sign out" can never reach "Delete and sign out".
  const stay = { label: 'Stay signed in', onPress: onClose };

  if (step === 'ask') {
    return (
      <AppWindow key="ask" title="Sign out?" onClose={onClose} actions={[stay, { label: 'Sign out', onPress: () => void send() }]}>
        <Text variant="bodyLarge">Your cards are kept in your account and are taken off this phone. To see them again, sign in with the same Google account.</Text>
        {hasDrafts && <Text variant="bodyLarge">What you filled in but did not save will be lost.</Text>}
      </AppWindow>
    );
  }

  if (step === 'send') {
    return (
      <AppWindow key="send" title="Sending your cards" onClose={onClose} actions={[stay]}>
        <ActivityIndicator accessibilityLabel="Please wait" />
      </AppWindow>
    );
  }

  return (
    <AppWindow key="left" title="Not everything is sent" onClose={onClose} actions={[stay, { label: 'Delete and sign out', onPress: leave }]}>
      <Text variant="bodyLarge">{step.cards === 0 ? `${sayLeft(step)}, but that is only on this phone.` : `${sayLeft(step)} could not be sent and ${step.cards === 1 && step.goals === 0 ? 'is' : 'are'} only on this phone.`}</Text>
      <Text variant="bodyLarge">If you sign out now, this is deleted and cannot be brought back. {step.cards + step.goals > step.refused ? 'Stay signed in and connect your phone to the internet, and it will be sent.' : 'Stay signed in to look at it first.'}</Text>
    </AppWindow>
  );
}
