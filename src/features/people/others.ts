// src/features/people/others.ts
// Everything the app knows about other people, as one: links, devotees and comments. They start with the sign-in and forget everything at the sign-out.
import type { SupabaseClient } from '@supabase/supabase-js';

import { createCommentsServer } from '@/features/comments/comments-server';
import { createComments, dayKey } from '@/features/comments/comments-store';
import { createDevoteesServer } from '@/features/devotees/devotees-server';
import { createDevotees } from '@/features/devotees/devotees-store';

import { createPeopleServer } from './people-server';
import { createPeople } from './people-store';

export function createOthers(client: SupabaseClient, parts: Parameters<typeof createPeople>[1]) {
  const people = createPeople(createPeopleServer(client), parts);
  const comments = createComments(createCommentsServer(client), { know: people.know, onRefused: () => void people.load() });
  const devotees = createDevotees(createDevoteesServer(client), {
    onGone(person) {
      comments.forget(person);
      // The link is gone too, and only the server knows how it ended.
      void people.load();
    },
  });
  const onRefresh = new Set<() => void>();

  return {
    people,
    comments,
    devotees,

    start(account: string) {
      people.start(account);
      devotees.start();
      comments.start(account);
    },

    // Forgets everybody at once.
    stop() {
      people.stop();
      devotees.stop();
      comments.stop();
    },

    // The comments on one of my own days. Whoever wrote there may have ended the link in the meantime, and the page says who can read it.
    async loadOwnDay(account: string, day: string) {
      const trouble = await comments.loadDays(account, day, day);
      if (comments.getState().days[dayKey(account, day)]?.length) void people.load();
      return trouble;
    },

    // The list of my devotees, and what is new from them.
    async loadDevotees() {
      const [list, news] = await Promise.all([devotees.load(), comments.loadNews()]);
      return list ?? news;
    },

    // The seven days of a devotee from this day on, with the comments.
    async loadWeek(person: string, from: string, to: string) {
      const [cards, words] = await Promise.all([devotees.loadWeek(person, from, to), comments.loadDays(person, from, to)]);
      return cards ?? words;
    },

    // For when the app is opened again or the internet is back. The open pages fetch what they show themselves.
    refresh() {
      void people.load();
      void comments.loadNews();
      onRefresh.forEach((listener) => listener());
    },

    onRefresh(listener: () => void) {
      onRefresh.add(listener);
      return () => {
        onRefresh.delete(listener);
      };
    },
  };
}

export type Others = ReturnType<typeof createOthers>;
