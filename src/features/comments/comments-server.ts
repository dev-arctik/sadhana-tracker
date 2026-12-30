// src/features/comments/comments-server.ts
// What the app asks the server about comments. Who may read, write and delete what is decided by the row rules there.
import type { SupabaseClient } from '@supabase/supabase-js';

import { answerOf } from '@/features/people/problems';

import type { Comment, News } from './types';

type NewsRow = { comment_id: string; owner_id: string; card_date: string; helper_id: string; created_at: string };

export function createCommentsServer(client: SupabaseClient) {
  return {
    // Those that I may read on the days of this devotee, the oldest first.
    async between(owner: string, from: string, to: string): Promise<Comment[]> {
      const rows = answerOf(await client.from('comments').select('id, owner_id, card_date, helper_id, author_id, body, created_at').eq('owner_id', owner).gte('card_date', from).lte('card_date', to).order('created_at'));
      return rows.map(({ id, owner_id, card_date, helper_id, author_id, body, created_at }) => ({ id, owner: owner_id, day: card_date, guide: helper_id, author: author_id, text: body, at: created_at }));
    },

    // The newest first.
    async news(): Promise<News[]> {
      const rows: NewsRow[] = answerOf(await client.rpc('new_comments'));
      return rows.map(({ comment_id, owner_id, card_date, helper_id, created_at }) => ({ id: comment_id, owner: owner_id, day: card_date, guide: helper_id, at: created_at }));
    },

    // The app gives the id, so a comment that is sent again after a lost answer cannot appear twice.
    async send({ id, owner, day, guide, author, text }: Omit<Comment, 'at'>): Promise<void> {
      answerOf(await client.from('comments').insert({ id, owner_id: owner, card_date: day, helper_id: guide, author_id: author, body: text }));
    },

    async remove(id: string): Promise<void> {
      answerOf(await client.from('comments').delete().eq('id', id));
    },

    // It may be marked already, for example on another phone.
    async markRead(reader: string, id: string): Promise<void> {
      answerOf(await client.from('comment_reads').upsert({ comment_id: id, reader_id: reader }, { onConflict: 'comment_id,reader_id', ignoreDuplicates: true }));
    },
  };
}

export type CommentsServer = ReturnType<typeof createCommentsServer>;
