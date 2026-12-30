// src/features/reminder/use-reminder.ts
// What the screens read about the evening reminder, and what happens when a reminder is touched.
import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { useEffect, useSyncExternalStore } from 'react';

import { reminders } from '@/features/account/account';
import { openDay } from '@/features/card/open-day';
import { isRealDay, sadhanaDay } from '@/lib/dates';
import { openTab } from '@/ui/tap-guard';

export const useReminder = () => useSyncExternalStore(reminders.subscribe, () => reminders.getState().reminder);

// Belongs on a screen that exists only while somebody is signed in. Opens the day that the touched reminder names, also when it is touched the next morning.
export function useTouchedReminder() {
  const touched = useLastNotificationResponse();

  useEffect(() => {
    if (!touched) return;
    clearLastNotificationResponse();
    const { day, account: owner } = touched.notification.request.content.data as { day?: string; account?: string };
    const today = sadhanaDay(new Date());
    // A reminder of somebody who has signed out meanwhile opens the app and nothing more.
    if (!day || !isRealDay(day) || day > today || owner !== reminders.account()) return;
    if (day === today) openTab('/');
    else openDay(day, today);
  }, [touched]);
}
