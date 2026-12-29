// src/features/card/use-draft.ts
// Holds the value of an edit screen and keeps it on the phone as a draft until it is saved or thrown away.
import { useEffect, useState, useSyncExternalStore } from 'react';

import { keepSoon } from '@/lib/keep-soon';

import type { DraftPlace } from './draft-store';
import { draftStore } from './stores';

export type EditState = {
  changed: boolean;
  // True when the screen opened with a draft from before.
  restored: boolean;
  // Call it when the value was saved or thrown away. The draft goes and no new one is written.
  finish: () => void;
};

export function useDraft<Value>({ path, title, date }: DraftPlace, start: Value, isChanged: (value: Value) => boolean) {
  const [kept] = useState(() => draftStore.read(path) as Value | null);
  const [value, setValue] = useState<Value>(kept ?? start);
  const [finished, setFinished] = useState(false);
  const changed = !finished && isChanged(value);

  useEffect(() => {
    if (!changed) return draftStore.remove(path);
    return keepSoon(() => draftStore.keep({ path, title, date }, value));
  }, [changed, value, path, title, date]);

  function finish() {
    setFinished(true);
    draftStore.remove(path);
  }

  const edit: EditState = { changed, restored: kept !== null, finish };
  return { value, setValue, edit };
}

export const useDrafts = () => useSyncExternalStore(draftStore.subscribe, draftStore.list);

export const discardDraft = (path: string) => draftStore.remove(path);
