// src/features/account/sign-out.tsx
// The windows of signing out. The last cards are sent first. Cards that cannot be sent stay on the phone, hidden, until the same person signs in here again.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';

import { isAllSent } from '@/features/sync/sync';
import { sadhanaDay } from '@/lib/dates';
import { AppWindow } from '@/ui/app-window';

import { account } from './account';
import { sayLeft, saySending, sendable } from './sign-out-words';

export function SignOutWindow({ onClose }: { onClose: () => void }) {
  const [left, setLeft] = useState(account.left);
  const today = sadhanaDay(new Date());
  const [sending, setSending] = useState(() => {
    const { cards, goal } = sendable(left, today);
    return cards > 0 || goal !== null;
  });

  useEffect(() => {
    if (!sending) return;
    let open = true;
    void account.lastCards().then((after) => {
      // The person may have changed their mind while the cards were on their way.
      if (!open) return;
      setLeft(after);
      setSending(false);
    });
    return () => {
      open = false;
    };
  }, [sending]);

  const stay = { label: 'Stay signed in', onPress: onClose };

  // Each step is a window of its own (key), so it starts at its top and ignores taps for a moment.
  if (sending) {
    return (
      <AppWindow key="send" title={saySending(left, today)} onClose={onClose} actions={[stay]}>
        <ActivityIndicator accessibilityLabel="Please wait" />
      </AppWindow>
    );
  }

  // The app never signs out by itself after sending. It always asks.
  const leave = () => {
    onClose();
    account.signOut().catch(console.error);
  };
  const { title, text } = isAllSent(left)
    ? { title: 'Sign out?', text: ['All your cards are saved in your account. They are removed from this phone.', 'To open them again, sign in with the same Google account.'] }
    : sayLeft(left, today);

  return (
    <AppWindow key="ask" title={title} onClose={onClose} actions={[stay, { label: 'Sign out', onPress: leave }]}>
      {text.map((line) => (
        <Text key={line} variant="bodyLarge">
          {line}
        </Text>
      ))}
    </AppWindow>
  );
}
