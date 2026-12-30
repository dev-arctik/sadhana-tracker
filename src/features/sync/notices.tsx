// src/features/sync/notices.tsx
// The few things about sending cards that a person should know. While everything goes well, nothing is shown.
import { useSyncExternalStore } from 'react';

import { sync } from '@/features/account/account';
import { openDay } from '@/features/card/open-day';
import { closeNotice, useNotice } from '@/features/card/use-card';
import { longDate } from '@/lib/dates';
import { useToday } from '@/lib/use-today';
import { Notice } from '@/ui/notice';

import { NOTHING } from './sync';

const never = () => () => {};
const useSync = () => useSyncExternalStore(sync?.subscribe ?? never, sync?.getState ?? (() => NOTHING));

// At the top of Today, about all days together.
export function SyncNotice() {
  const today = useToday();
  const { waiting, late, wrongDate, refused } = useSync();

  if (wrongDate) return <Notice text="The date on this phone is not right, so your cards cannot be sent. They are safe on this phone. Correct the date in the phone’s settings." />;
  if (refused && refused !== today) {
    return <Notice text={`The card of ${longDate(refused, today)} could not be sent.`} action={{ label: 'Open this day', onPress: () => openDay(refused, today) }} />;
  }
  if (late) {
    return <Notice text={`${waiting === 1 ? '1 day is' : `${waiting} days are`} not sent yet. Your cards are safe on this phone and go out as soon as there is internet.`} />;
  }
  return null;
}

// On the card of one day.
export function DayNotice({ date }: { date: string }) {
  const notice = useNotice(date);

  if (notice === 'refused') return <Notice text="This day could not be sent. It is still on this phone. Look at what you filled in, change what may be wrong and save it again." />;
  if (notice === 'replaced') return <Notice text="You changed this day later on another phone. That newer version is shown now." action={{ label: 'Close', onPress: () => closeNotice(date) }} />;
  return null;
}
