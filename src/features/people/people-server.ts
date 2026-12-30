// src/features/people/people-server.ts
// What the app asks the server about other people: search, links, photos and streaks. A failure is thrown as a PeopleProblem.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Profile, Role } from '@/features/account/types';
import { type FriendDay, type SharingChange, TICK_COLUMNS, type TickRow, toShared, toTickRow, toTicks } from '@/features/sharing/server-names';
import type { Sharing } from '@/features/sharing/types';

import { answerOf, PeopleProblem } from './problems';
import type { Ask, Link, LinkKind, Person } from './types';

type LinkRow = { link_id: string; i_am_devotee: boolean; other_id: string; other_name: string; other_temple_or_city: string | null; kind: LinkKind; status: Link['status']; i_asked: boolean; created_at: string; closed_at: string | null };
type PersonRow = { person_id: string; display_name: string; temple_or_city?: string | null; role?: Role | null; mala_streak?: number | null; days?: FriendDay[] };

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
  const call = async <Answer>(name: string, values: Record<string, unknown> = {}): Promise<Answer> => answerOf(await client.rpc(name, values));

  return {
    links: async () => (await call<LinkRow[]>('my_links')).map(toLink),

    // My own profile, because it may have been changed on another phone. Null when there is none any more.
    async me(account: string): Promise<{ profile: Profile; sharing: Sharing } | null> {
      const [profiles, ticks] = await Promise.all([
        client.from('profiles').select('display_name, temple_or_city, role, is_visible').eq('id', account),
        client.from('friend_visibility').select(TICK_COLUMNS).eq('owner_id', account),
      ]);
      const found = answerOf(profiles);
      const rows = answerOf(ticks) as unknown as TickRow[];
      if (found.length === 0 || rows.length === 0) return null;
      const { display_name, temple_or_city, role, is_visible } = found[0];
      return { profile: { name: display_name, templeOrCity: temple_or_city, role: role as Role }, sharing: { isVisible: is_visible, ticks: toTicks(rows[0]) } };
    },

    search: async (text: string) => (await call<PersonRow[]>('search_people', { p_query: text })).map(toPerson),

    // Null when the account does not exist any more.
    async person(id: string): Promise<Person | null> {
      const row = await call<PersonRow | null>('friend_profile', { p_person: id });
      return row && { ...toPerson(row), shared: toShared(row.days) };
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

    ask: (person: string, { kind, iAmDevotee }: Ask) => call<string>('request_link', { p_other: person, p_kind: kind, p_i_am_devotee: iAmDevotee }),

    answer: (link: string, accept: boolean) => call<void>('answer_link', { p_link: link, p_accept: accept }),

    // Ends an active link, or cancels my own request.
    end: (link: string) => call<void>('end_link', { p_link: link }),

    // Null removes the photo.
    setPhoto: (photo: string | null) => call<void>('set_my_photo', { p_photo: photo }),

    async saveProfile(account: string, { name, templeOrCity }: Pick<Profile, 'name' | 'templeOrCity'>) {
      const rows = answerOf(await client.from('profiles').update({ display_name: name, temple_or_city: templeOrCity }).eq('id', account).select('id'));
      if (rows.length === 0) throw new PeopleProblem('down');
    },

    // Changes only what was touched. A row that did not change is a failure, because the page would say something untrue.
    async share(account: string, { isVisible, ticks }: SharingChange) {
      const changed: unknown[][] = [];
      if (isVisible !== undefined) changed.push(answerOf(await client.from('profiles').update({ is_visible: isVisible }).eq('id', account).select('id')));
      if (ticks) changed.push(answerOf(await client.from('friend_visibility').update(toTickRow(ticks)).eq('owner_id', account).select('owner_id')));
      if (changed.some((rows) => rows.length === 0)) throw new PeopleProblem('down');
    },

    changeRole: (role: Role) => call<void>('change_role', { p_role: role }),
  };
}

export type PeopleServer = ReturnType<typeof createPeopleServer>;
