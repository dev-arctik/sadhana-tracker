// src/features/people/people-server.ts
// What the app asks the server about other people: search, links, photos and streaks. Each failure becomes a reason that the screens have words for.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Profile, Role } from '@/features/account/types';

import type { Ask, Link, LinkKind, Person } from './types';

// offline: no answer. down: the server has a problem of its own. The others are refusals of the server.
export type Reason = 'offline' | 'down' | 'roleNotAllowed' | 'counsellorPlaceTaken' | 'alreadyOpen' | 'notOpen' | 'endLinksFirst';

export class PeopleProblem extends Error {
  constructor(readonly reason: Reason) {
    super(reason);
  }
}

const REFUSALS: Record<string, Reason> = {
  helper_role_not_allowed: 'roleNotAllowed',
  counsellor_place_taken: 'counsellorPlaceTaken',
  link_not_pending: 'notOpen',
  link_not_found: 'notOpen',
  end_links_first: 'endLinksFirst',
};

type Result = { status: number; error: { code?: string; message: string } | null };

function sort({ status, error }: Result): PeopleProblem {
  // Supabase answers a lost connection with status 0.
  if (status === 0) return new PeopleProblem('offline');
  if (error?.code === '23505') return new PeopleProblem('alreadyOpen');
  const reason = REFUSALS[error?.message ?? ''];
  if (reason) return new PeopleProblem(reason);
  console.error(error);
  return new PeopleProblem('down');
}

type LinkRow = { link_id: string; i_am_devotee: boolean; other_id: string; other_name: string; other_temple_or_city: string | null; kind: LinkKind; status: Link['status']; i_asked: boolean; created_at: string; closed_at: string | null };
type PersonRow = { person_id: string; display_name: string; temple_or_city?: string | null; role?: Role | null; mala_streak?: number | null };

const toLink = (row: LinkRow): Link => ({
  id: row.link_id,
  iAmDevotee: row.i_am_devotee,
  person: { id: row.other_id, name: row.other_name, templeOrCity: row.other_temple_or_city },
  kind: row.kind,
  status: row.status,
  iAsked: row.i_asked,
  createdAt: row.created_at,
  closedAt: row.closed_at,
});

const toPerson = (row: PersonRow): Person => ({ id: row.person_id, name: row.display_name, role: row.role ?? null, templeOrCity: row.temple_or_city ?? null, streak: row.mala_streak ?? null });

// The most photos that the server sends at once.
const MOST_PHOTOS = 50;

export function createPeopleServer(client: SupabaseClient) {
  async function call<Answer>(name: string, values: Record<string, unknown> = {}): Promise<Answer> {
    const result = await client.rpc(name, values);
    if (result.error) throw sort(result);
    return result.data as Answer;
  }

  return {
    links: async () => (await call<LinkRow[]>('my_links')).map(toLink),

    // My own profile, because it may have been changed on another phone.
    async me(account: string): Promise<{ profile: Profile; isVisible: boolean }> {
      const result = await client.from('profiles').select('display_name, temple_or_city, role, is_visible').eq('id', account).maybeSingle();
      if (result.error) throw sort(result);
      // Nobody is signed in any more.
      if (!result.data) throw new PeopleProblem('down');
      const { display_name, temple_or_city, role, is_visible } = result.data;
      return { profile: { name: display_name, templeOrCity: temple_or_city, role: role as Role }, isVisible: is_visible };
    },

    search: async (text: string) => (await call<PersonRow[]>('search_people', { p_query: text })).map(toPerson),

    // Null when the account does not exist any more.
    async person(id: string): Promise<Person | null> {
      const row = await call<PersonRow | null>('friend_profile', { p_person: id });
      return row && toPerson(row);
    },

    // Somebody without a photo, or hidden from me, is left out.
    async photos(people: string[]): Promise<Record<string, string>> {
      const photos: Record<string, string> = {};
      for (let first = 0; first < people.length; first += MOST_PHOTOS) {
        const part = await call<{ person_id: string; photo: string }[]>('photos_of', { p_people: people.slice(first, first + MOST_PHOTOS) });
        for (const { person_id, photo } of part) photos[person_id] = photo;
      }
      return photos;
    },

    // Null when this person is not my devotee.
    streak: (person: string) => call<number | null>('streak_for', { p_person: person }),

    ask: (person: string, { kind, iAmDevotee }: Ask) => call<string>('request_link', { p_other: person, p_kind: kind, p_i_am_devotee: iAmDevotee }),

    answer: (link: string, accept: boolean) => call<void>('answer_link', { p_link: link, p_accept: accept }),

    // Ends an active link, or cancels my own request.
    end: (link: string) => call<void>('end_link', { p_link: link }),

    changeRole: (role: Role) => call<void>('change_role', { p_role: role }),
  };
}

export type PeopleServer = ReturnType<typeof createPeopleServer>;
