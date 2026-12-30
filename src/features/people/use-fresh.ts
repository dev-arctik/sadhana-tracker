// src/features/people/use-fresh.ts
// Fetches what a page shows about other people each time it is opened, when the app is opened again, and when the internet is back.
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { others } from '@/features/account/account';

import type { Trouble } from './problems';

// load has to stay the same function as long as it fetches the same thing (useCallback).
export function useFresh(load: () => Promise<Trouble | null>) {
  const [state, setState] = useState<{ busy: boolean; trouble: Trouble | null }>({ busy: false, trouble: null });
  const last = useRef(0);

  const run = useCallback(async () => {
    const turn = ++last.current;
    setState((now) => ({ ...now, busy: true }));
    const trouble = await load();
    // Another week may be on the page by now.
    if (turn === last.current) setState({ busy: false, trouble });
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void run();
      return others?.onRefresh(() => void run());
    }, [run]),
  );

  return { ...state, retry: () => void run() };
}
