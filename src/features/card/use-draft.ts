// src/features/card/use-draft.ts
// Holds the value of an edit screen and keeps it on the phone as a draft until it is saved or thrown away.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import type { DraftPlace } from './draft-store';
import { draftStore } from './stores';

// Written shortly after the last letter instead of at each one, which would make typing slow on an old phone.
const PAUSE = 400;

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
    const keep = () => {
      try {
        draftStore.keep({ path, title, date }, value);
      } catch (error) {
        // A full phone must not stop the person from typing. Save shows its own message.
        console.error(error);
      }
    };
    const timer = setTimeout(keep, PAUSE);
    // Android may close the app at any moment once it is in the background, so it does not wait there.
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') keep();
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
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
