// src/features/card/use-draft.ts
// Holds the value of an edit screen and keeps it on the phone as a draft until it is saved or thrown away.
import { useEffect, useState, useSyncExternalStore } from 'react';

import { keepSoon } from '@/lib/keep-soon';

import type { DraftPlace } from './draft-store';
import { follow, type Form } from './follow';
import { draftStore } from './stores';

export type EditState = {
  changed: boolean;
  // True when the screen opened with a draft from before.
  restored: boolean;
  // True when the card was changed on another phone after the person began. Saving would replace that, so the page asks first.
  replaces: boolean;
  // Becomes another text when the form was filled again from a changed card.
  startedFrom: string;
  // Call it when the value was saved or thrown away. The draft goes and no new one is written.
  finish: () => void;
};

export function useDraft<Value>({ path, title, date }: DraftPlace, start: Value, contentOf: (value: Value) => string) {
  const [kept] = useState(() => draftStore.read(path) as { value: Value; startedFrom: string | null } | null);
  // A draft of an older version does not say what it started from. Then the card as it is now has to do.
  const [form, setForm] = useState<Form<Value>>(() => ({ value: kept ? kept.value : start, startedFrom: kept?.startedFrom ?? contentOf(start) }));
  const [finished, setFinished] = useState(false);
  const now = finished ? { form, changed: false, replaces: false } : follow(form, start, contentOf);
  if (now.form !== form) setForm(now.form);
  const { changed, replaces } = now;
  const { value, startedFrom } = now.form;

  useEffect(() => {
    if (!changed) return draftStore.remove(path);
    return keepSoon(() => draftStore.keep({ path, title, date }, value, startedFrom));
  }, [changed, value, startedFrom, path, title, date]);

  const setValue = (next: Value | ((before: Value) => Value)) => setForm((before) => ({ ...before, value: next instanceof Function ? next(before.value) : next }));

  function finish() {
    setFinished(true);
    draftStore.remove(path);
  }

  const edit: EditState = { changed, restored: kept !== null, replaces, startedFrom, finish };
  return { value, setValue, edit };
}

export const useDrafts = () => useSyncExternalStore(draftStore.subscribe, draftStore.list);

export const discardDraft = (path: string) => draftStore.remove(path);
