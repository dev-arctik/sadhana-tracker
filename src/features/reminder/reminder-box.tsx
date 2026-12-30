// src/features/reminder/reminder-box.tsx
// What Today says about the evening reminder: the offer, and once after it was turned on from there the note that it is on.
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { reminders } from '@/features/account/account';
import { sayTime } from '@/features/card/times';
import { useIs24Hour } from '@/lib/use-24-hour';
import { Notice } from '@/ui/notice';
import { OfferBox } from '@/ui/offer-box';
import { openScreen } from '@/ui/tap-guard';

import { useReminder } from './use-reminder';

export const ReminderOffer = () => <OfferBox title="Want an evening reminder?" text="Only on days when the card is still empty." label="Choose a time" onPress={() => openScreen('/reminder?from=today')} onClose={reminders.closeOffer} />;

function JustOn({ time }: { time: string }) {
  const is24 = useIs24Hour();
  // It stays for this visit and is gone when the person comes back to Today.
  useFocusEffect(useCallback(() => reminders.forgetNote, []));
  return <Notice text={`Your reminder is on, ${sayTime(time, is24)}.`} />;
}

export function ReminderNote() {
  const reminder = useReminder();
  return reminder?.isJustOn && reminder.time ? <JustOn time={reminder.time} /> : null;
}
