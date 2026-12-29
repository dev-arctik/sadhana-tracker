// src/lib/use-today.ts
// Gives a screen the current sadhana day and updates it at 2 am, also when the app was asleep or the phone's clock was changed.
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { nextDayChange, sadhanaDay } from './dates';

const ONE_MINUTE = 60_000;

export function useToday(): string {
  const [today, setToday] = useState(() => sadhanaDay(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    // Looks again at least once a minute, because a long timer does not notice a changed clock or time zone.
    const check = () => {
      const now = new Date();
      setToday(sadhanaDay(now));
      clearTimeout(timer);
      timer = setTimeout(check, Math.min(nextDayChange(now).getTime() - now.getTime(), ONE_MINUTE));
    };
    check();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
  }, []);

  return today;
}
