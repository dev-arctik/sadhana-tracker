// src/features/comments/rules.ts
// How comments become conversations, who can write in them, and which day has something new. The server checks the same rules again.
import type { Link } from '@/features/people/types';

import type { Comment, News } from './types';

export type Conversation = {
  guide: string;
  name: string;
  // The oldest first.
  comments: Comment[];
  hasNew: boolean;
  // Null as long as the links are not known.
  isLinked: boolean | null;
  canReply: boolean;
};

const oldestFirst = (one: Comment, other: Comment) => one.at.localeCompare(other.at);

// The conversations on one of my own days, those with something new first and then by name.
export function toConversations(comments: Comment[], fresh: ReadonlySet<string>, links: Link[] | null, nameOf: (person: string) => string | null): Conversation[] {
  return [...new Set(comments.map(({ guide }) => guide))]
    .map((guide) => {
      const own = comments.filter((comment) => comment.guide === guide).sort(oldestFirst);
      const isLinked = links && links.some(({ person, status, iAmDevotee }) => person.id === guide && status === 'active' && iAmDevotee);
      // I can only reply. When the last words of the guide are deleted, there is nothing to reply to.
      return { guide, name: nameOf(guide) ?? '', comments: own, hasNew: own.some(({ id }) => fresh.has(id)), isLinked, canReply: isLinked === true && own.some(({ author }) => author === guide) };
    })
    .sort((one, other) => Number(other.hasNew) - Number(one.hasNew) || one.name.localeCompare(other.name));
}

// For the row on Today: the newest earlier day of mine with an unread comment, and who wrote there last. Today shows its comments itself.
export function newestDay(news: News[], account: string, today: string): News | null {
  const earlier = news.filter(({ owner, day }) => owner === account && day < today);
  return earlier.sort((one, other) => other.day.localeCompare(one.day) || other.at.localeCompare(one.at))[0] ?? null;
}

// The day with the newest unread reply of a devotee.
export const newestReply = (news: News[], devotee: string) => [...news].sort((one, other) => other.at.localeCompare(one.at)).find(({ owner }) => owner === devotee)?.day ?? null;
