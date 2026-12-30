// src/features/comments/use-comments.ts
// What the screens read about comments. Without a server there are none.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';

import { others } from '@/features/account/account';

import { NO_COMMENTS } from './comments-store';
import type { Comment } from './types';

const never = () => () => {};

export const useComments = () => useSyncExternalStore(others?.comments.subscribe ?? never, others?.comments.getState ?? (() => NO_COMMENTS));

// Fetches which comments are new each time the screen is opened.
export function useFreshNews() {
  useFocusEffect(useCallback(() => void others?.comments.loadNews(), []));
}

// Those that were new at any time since the page was opened. A comment counts as read once it was on the screen, but its mark stays until the person leaves.
export function useNewHere(comments: Comment[]): ReadonlySet<string> {
  const { news } = useComments();
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const more = comments.filter(({ id }) => !kept.has(id) && news?.some((one) => one.id === id));
  if (more.length > 0) setKept(new Set([...kept, ...more.map(({ id }) => id)]));

  useFocusEffect(useCallback(() => () => setKept(new Set()), []));
  return kept;
}
