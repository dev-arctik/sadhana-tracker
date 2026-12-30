// src/features/comments/comments-store.ts
// Keeps the comments that were fetched, and which of them are new, while somebody is signed in. It lives in memory only and is emptied at the sign-out.
// Every answer is checked against the account that asked for it, so a late one can never show up for the next person.
import { type Reason, reasonOf, type Trouble, troubleOf } from '@/features/people/problems';
import { addDays } from '@/lib/dates';
import { createMemory } from '@/lib/memory';

import type { CommentsServer } from './comments-server';
import type { Comment, News } from './types';

export type CommentsState = {
  // Whose own days these are. Null when nobody is signed in.
  account: string | null;
  // Null until the server has answered once.
  news: News[] | null;
  // By dayKey. A day that was not fetched yet is missing, and one without comments has an empty list.
  days: Readonly<Record<string, Comment[]>>;
};

export const NO_COMMENTS: CommentsState = { account: null, news: null, days: {} };

export const dayKey = (owner: string, day: string) => `${owner} ${day}`;

// know makes sure that the names of these people can be shown. onRefused is called when the server no longer lets me write.
type Parts = { know: (people: string[]) => Promise<void>; onRefused: () => void };

type Job = {
  account: string;
  // Counts the questions, so an answer that was asked for earlier never replaces a newer one.
  turn: number;
  shown: Map<string, number>;
  // Read on this phone, and which of those the server has not been told yet.
  read: Set<string>;
  untold: Set<string>;
};

const NEWS = 'news';

function daysBetween(from: string, to: string): string[] {
  const days = [from];
  while (days.at(-1)! < to) days.push(addDays(days.at(-1)!, 1));
  return days;
}

export function createComments(server: CommentsServer, { know, onRefused }: Parts) {
  const { subscribe, getState, set } = createMemory(NO_COMMENTS);
  let job: Job | null = null;

  const isNewest = (mine: Job, turn: number, ...about: string[]) => job === mine && about.every((what) => turn > (mine.shown.get(what) ?? 0));

  // On my own days the guides may be people whose link ended long ago. On other days it is me.
  const guidesOf = (mine: Job, comments: News[]) => comments.filter(({ owner }) => owner === mine.account).map(({ guide }) => guide);

  // A mark that could not be sent is sent again with the next question. One that is refused belongs to a comment that is gone.
  async function tell(mine: Job) {
    await Promise.all(
      [...mine.untold].map(async (id) => {
        const reason = await server.markRead(mine.account, id).then(() => null, reasonOf);
        if (reason === null || reason === 'notAllowed') mine.untold.delete(id);
      }),
    );
  }

  async function loadNews(): Promise<Trouble | null> {
    const mine = job;
    if (!mine) return null;
    const turn = ++mine.turn;
    try {
      await tell(mine);
      const news = await server.news();
      await know(guidesOf(mine, news));
      if (!isNewest(mine, turn, NEWS)) return null;
      mine.shown.set(NEWS, turn);
      set({ news: news.filter(({ id }) => !mine.read.has(id)) });
      return null;
    } catch (error) {
      return troubleOf(error);
    }
  }

  async function loadDays(owner: string, from: string, to: string): Promise<Trouble | null> {
    const mine = job;
    if (!mine) return null;
    const turn = ++mine.turn;
    try {
      const comments = await server.between(owner, from, to);
      await know(guidesOf(mine, comments));
      const fresh = daysBetween(from, to).filter((day) => isNewest(mine, turn, owner, dayKey(owner, day)));
      if (fresh.length === 0) return null;
      fresh.forEach((day) => mine.shown.set(dayKey(owner, day), turn));
      set({ days: { ...getState().days, ...Object.fromEntries(fresh.map((day) => [dayKey(owner, day), comments.filter((comment) => comment.day === day)])) } });
      return null;
    } catch (error) {
      return troubleOf(error);
    }
  }

  const commentsOf = (owner: string, day: string) => getState().days[dayKey(owner, day)] ?? [];

  // Changes the comments of one day on the server and fetches them again. Returns why it did not work, or null.
  // When the connection broke, the server may have done it all the same, so the fresh comments decide what is said.
  async function act({ owner, day }: Pick<Comment, 'owner' | 'day'>, work: (account: string) => Promise<void>, isDone: (comments: Comment[]) => boolean, change: (comments: Comment[], account: string) => Comment[]): Promise<Reason | null> {
    const mine = job;
    if (!mine) return 'down';
    const reason = await work(mine.account).then(() => null, reasonOf);
    if (job !== mine) return null;
    const isFresh = (await loadDays(owner, day, day)) === null;
    if (job !== mine || (isFresh && isDone(commentsOf(owner, day)))) return null;
    // It worked, but the comments could not be fetched again. Then it is shown from here.
    if (reason === null && !isFresh) set({ days: { ...getState().days, [dayKey(owner, day)]: change(commentsOf(owner, day), mine.account) } });
    if (reason === 'notAllowed') onRefused();
    return reason;
  }

  return {
    subscribe,
    getState,

    start(account: string) {
      job = { account, turn: 0, shown: new Map(), read: new Set(), untold: new Set() };
      set({ ...NO_COMMENTS, account });
      void loadNews();
    },

    // Forgets every comment at once.
    stop() {
      job = null;
      set(NO_COMMENTS);
    },

    loadNews,
    loadDays,

    // For somebody who is no longer my devotee.
    forget(owner: string) {
      const { news, days } = getState();
      // An answer that is still on its way must not bring them back.
      job?.shown.set(owner, job.turn);
      set({ news: news && news.filter((one) => one.owner !== owner), days: Object.fromEntries(Object.entries(days).filter(([key]) => !key.startsWith(owner))) });
    },

    // Sending the same id again is safe: the server keeps one, and it counts as sent.
    send: (comment: Omit<Comment, 'author' | 'at'>) =>
      act(
        comment,
        (author) =>
          server.send({ ...comment, author }).catch((error) => {
            if (reasonOf(error) !== 'alreadyThere') throw error;
          }),
        (comments) => comments.some(({ id }) => id === comment.id),
        (comments, author) => [...comments, { ...comment, author, at: new Date().toISOString() }],
      ),

    remove: (comment: Comment) =>
      act(
        comment,
        () => server.remove(comment.id),
        (comments) => comments.every(({ id }) => id !== comment.id),
        (comments) => comments.filter(({ id }) => id !== comment.id),
      ),

    markRead(ids: string[]) {
      const fresh = ids.filter((id) => job && !job.read.has(id));
      if (!job || fresh.length === 0) return;
      fresh.forEach((id) => (job!.read.add(id), job!.untold.add(id)));
      const { news } = getState();
      set({ news: news && news.filter(({ id }) => !job!.read.has(id)) });
      void tell(job);
    },
  };
}

export type Comments = ReturnType<typeof createComments>;
