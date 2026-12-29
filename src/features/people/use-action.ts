// src/features/people/use-action.ts
// One thing at a time that the server has to do for a button: whether it is running, and why it did not work.
import { useEffect, useRef, useState } from 'react';

import type { Reason } from './people-server';

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const isOpen = useRef(true);

  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  // leave is called when it worked and the page closes with it. Until then the button stays busy, so nothing can be touched twice.
  async function run(work: () => Promise<Reason | null> | undefined, leave?: () => void) {
    if (busy) return;
    setBusy(true);
    setReason(null);
    const answer = (await work()) ?? null;
    // The person has signed out or gone back in the meantime. They must not be taken to another page.
    if (!isOpen.current) return;
    setReason(answer);
    if (answer === null && leave) leave();
    else setBusy(false);
  }

  return { busy, reason, run };
}

export type Action = ReturnType<typeof useAction>;
