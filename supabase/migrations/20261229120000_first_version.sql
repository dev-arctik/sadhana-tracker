-- supabase/migrations/20261229120000_first_version.sql
-- The whole server database of the first version: tables, row rules (who may read and write what), and the functions the app calls.
-- The tests are in supabase/tests. Once this has run on the real server, never change it: every later change is a new file.

-- ===== 1. Types and tables =====
create schema if not exists private;

-- One line without extra spaces, and without signs that nobody can see or that turn the direction of the text around.
-- The joiners U+200C, U+200D and U+FE0F stay, because Indian scripts and emoji need them. The app does the same (src/lib/tidy.ts).
create function private.one_line(p_text text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(
    regexp_replace(p_text, '[\u0001-\u0008\u000e-\u001f\u007f-\u0084\u0086-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0e\ufeff\uffa0]', '', 'g'),
    '[\s\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+', ' ', 'g')) $$;

-- What of a text can be seen. Joiners alone show nothing.
create function private.visible(p_text text) returns text language sql immutable set search_path = '' as $$
  select translate(private.one_line(p_text), U&'\200C\200D\FE0F', '') $$;

create type public.app_role as enum ('devotee', 'mentor', 'counsellor');
create type public.link_kind as enum ('mentor', 'counsellor');
create type public.link_status as enum ('pending', 'active', 'declined', 'cancelled', 'ended');

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  -- Limits always count the whole text that is stored, and not a shortened one. Otherwise spaces could make it as long as somebody likes.
  display_name   text not null check (char_length(display_name) <= 60 and char_length(private.visible(display_name)) >= 2),
  -- Optional line that tells people with the same name apart. Empty is always stored as null.
  temple_or_city text check (char_length(temple_or_city) between 1 and 60),
  role           public.app_role not null default 'devotee',
  is_visible     boolean not null default true,
  time_zone      text not null default 'Asia/Kolkata',
  created_at     timestamptz not null default now()
);

-- One small JPEG per person, made by the app. In the database, so that hiding, deleting and backups follow the same rules as the profile.
create table public.profile_photos (
  owner_id uuid primary key references public.profiles (id) on delete cascade,
  photo    bytea not null check (octet_length(photo) <= 102400 and substr(photo, 1, 3) = '\xffd8ff'::bytea)
);

create table public.friend_visibility (
  owner_id         uuid primary key references public.profiles (id) on delete cascade,
  show_rounds      boolean not null default false,
  show_reading     boolean not null default false,
  show_hearing     boolean not null default false,
  show_seva        boolean not null default false,
  show_wake_sleep  boolean not null default false,
  show_phone_waste boolean not null default false
);

create table public.mala_goals (
  owner_id  uuid not null references public.profiles (id) on delete cascade,
  starts_on date not null check (starts_on between '2000-01-01' and '2100-01-01'),
  goal      smallint not null check (goal between 1 and 200),
  primary key (owner_id, starts_on)
);

create table public.daily_cards (
  owner_id            uuid not null references public.profiles (id) on delete cascade,
  -- The streak calculates with this date, also in the search of other people. A date at the edge of what Postgres knows would make their search fail.
  card_date           date not null check (card_date between '2000-01-01' and '2100-01-01'),
  mala_goal           smallint not null check (mala_goal between 1 and 200),
  rounds              smallint check (rounds between 0 and 500),
  -- Postgres also knows 24:00 as a time, which the phone does not.
  wake_time           time check (wake_time < '24:00'),
  sleep_time          time check (sleep_time < '24:00'),
  phone_waste_minutes smallint check (phone_waste_minutes between 0 and 1440),
  -- True only when the person said "No seva". False without seva entries still means "not filled in".
  no_seva             boolean not null default false,
  edited_at           timestamptz not null,
  updated_at          timestamptz not null default now(),
  primary key (owner_id, card_date)
);
create index daily_cards_pull_idx on public.daily_cards (owner_id, updated_at);

create table public.reading_entries (
  owner_id  uuid not null,
  card_date date not null,
  position  smallint not null check (position between 1 and 20),
  minutes   smallint not null check (minutes between 0 and 1440),
  book      text check (char_length(book) <= 200),
  primary key (owner_id, card_date, position),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade
);

create table public.hearing_entries (
  owner_id  uuid not null,
  card_date date not null,
  position  smallint not null check (position between 1 and 20),
  minutes   smallint not null check (minutes between 0 and 1440),
  notes     text check (char_length(notes) <= 2000),
  link      text check (char_length(link) <= 500 and link ~* '^https?://'),
  primary key (owner_id, card_date, position),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade
);

create table public.seva_entries (
  owner_id    uuid not null,
  card_date   date not null,
  position    smallint not null check (position between 1 and 20),
  description text not null check (char_length(description) <= 300 and private.visible(description) <> ''),
  minutes     smallint check (minutes between 0 and 1440),
  primary key (owner_id, card_date, position),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade
);

create table public.mentor_links (
  id           uuid primary key default gen_random_uuid(),
  devotee_id   uuid not null references public.profiles (id) on delete cascade,
  helper_id    uuid not null references public.profiles (id) on delete cascade,
  kind         public.link_kind not null,
  status       public.link_status not null default 'pending',
  requested_by uuid not null,
  created_at   timestamptz not null default now(),
  accepted_at  timestamptz,
  closed_at    timestamptz,
  closed_by    uuid,
  check (devotee_id <> helper_id),
  check (closed_by in (devotee_id, helper_id)),
  check (requested_by in (devotee_id, helper_id))
);
-- The database itself refuses a second active counsellor.
create unique index one_active_counsellor
  on public.mentor_links (devotee_id) where (kind = 'counsellor' and status = 'active');
-- The same pair cannot hold two open links of the same kind.
create unique index one_open_link_per_pair
  on public.mentor_links (devotee_id, helper_id, kind) where (status in ('pending', 'active'));
create index mentor_links_helper_idx on public.mentor_links (helper_id, status);

-- A conversation belongs to one day and one mentor or counsellor (helper_id). Only that person and the card's owner write in it.
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null,
  card_date  date not null,
  helper_id  uuid not null references public.profiles (id) on delete cascade,
  author_id  uuid not null,
  body       text not null check (char_length(body) <= 1000 and private.visible(body) <> ''),
  created_at timestamptz not null default now(),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade,
  check (owner_id <> helper_id),
  check (author_id in (owner_id, helper_id))
);
create index comments_card_idx on public.comments (owner_id, card_date);
create index comments_helper_idx on public.comments (helper_id);

-- Which comments a person has read. Only that person sees it, so nobody learns whether their comment was read.
create table public.comment_reads (
  comment_id uuid not null references public.comments (id) on delete cascade,
  reader_id  uuid not null references public.profiles (id) on delete cascade,
  primary key (comment_id, reader_id)
);
create index comment_reads_reader_idx on public.comment_reads (reader_id);

-- ===== 2. Private helpers (this schema is never exposed by the API) =====
create function private.is_active_helper(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.mentor_links l
    where l.devotee_id = p_owner and l.helper_id = (select auth.uid()) and l.status = 'active'
  );
$$;

-- The one rule for what a hidden profile still shows (photo, temple or city, role, streak): the person, and their active mentors and counsellor.
create function private.may_see(p_person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and (
    p_person = (select auth.uid())
    or exists (select 1 from public.profiles p where p.id = p_person and p.is_visible)
    or private.is_active_helper(p_person));
$$;

-- A mentor or a counsellor can be a mentor, and only a counsellor can be a counsellor.
create function private.can_help(p_role public.app_role, p_kind public.link_kind) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_role = 'counsellor' or (p_role = 'mentor' and p_kind = 'mentor'), false);
$$;

-- The owner can only reply: the helper must have written in this conversation first, and the link must still be active.
create function private.may_reply(p_card_date date, p_helper uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.mentor_links l
    where l.devotee_id = (select auth.uid()) and l.helper_id = p_helper and l.status = 'active'
  ) and exists (
    select 1 from public.comments c
    where c.owner_id = (select auth.uid()) and c.card_date = p_card_date and c.helper_id = p_helper and c.author_id = p_helper
  );
$$;

-- The sadhana day starts at 02:00.
create function private.sadhana_day(p_time_zone text) returns date language sql stable set search_path = '' as $$
  select ((now() at time zone p_time_zone) - interval '2 hours')::date $$;

-- Today for this person, in their own time zone. It stays closed to the app, because it would tell something about other people.
create function private.sadhana_today(p_owner uuid) returns date
language sql stable security definer set search_path = '' as $$
  select private.sadhana_day(p.time_zone)
  from public.profiles p where p.id = p_owner;
$$;

-- Counts days in a row that met that day's own goal, ending today or yesterday. Must pass every case in shared/streak-cases.json.
create function private.mala_streak(p_owner uuid, p_today date) returns integer
language sql stable security definer set search_path = '' as $$
  with done as (
    select c.card_date, c.card_date - (row_number() over (order by c.card_date))::int as run
    from public.daily_cards c
    where c.owner_id = p_owner and c.rounds >= c.mala_goal and c.card_date <= p_today
  )
  select coalesce((
    select count(*)::int from done group by done.run having max(done.card_date) >= p_today - 1
  ), 0);
$$;

-- Keeps the name and the temple or city on one line, however they are written.
create function private.tidy_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.display_name := private.one_line(new.display_name);
  new.temple_or_city := nullif(private.one_line(new.temple_or_city), '');
  return new;
end $$;
create trigger tidy_profile before insert or update of display_name, temple_or_city on public.profiles
  for each row execute function private.tidy_profile();

-- An unknown time zone would make every calculation of this person's day fail, also in the search of other people.
create function private.check_time_zone() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform now() at time zone new.time_zone;
  return new;
end $$;
create trigger check_time_zone before insert or update of time_zone on public.profiles
  for each row execute function private.check_time_zone();

-- "No seva" and seva entries exclude each other, also for writes that do not go through save_card.
create function private.refuse_no_seva_with_entries() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.seva_entries s where s.owner_id = new.owner_id and s.card_date = new.card_date) then
    raise exception 'no_seva_with_entries';
  end if;
  return new;
end $$;
create trigger no_seva_with_entries before update of no_seva on public.daily_cards
  for each row when (new.no_seva) execute function private.refuse_no_seva_with_entries();

-- "for share" makes this wait for a change to the same card that is still going on.
create function private.refuse_entry_with_no_seva() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.daily_cards c where c.owner_id = new.owner_id and c.card_date = new.card_date for share;
  if exists (select 1 from public.daily_cards c
             where c.owner_id = new.owner_id and c.card_date = new.card_date and c.no_seva) then
    raise exception 'no_seva_with_entries';
  end if;
  return new;
end $$;
create trigger seva_entry_with_no_seva before insert or update on public.seva_entries
  for each row execute function private.refuse_entry_with_no_seva();

-- ===== 3. Row-level security =====
alter table public.profiles          enable row level security;
alter table public.profile_photos    enable row level security;
alter table public.friend_visibility enable row level security;
alter table public.mala_goals        enable row level security;
alter table public.daily_cards       enable row level security;
alter table public.reading_entries   enable row level security;
alter table public.hearing_entries   enable row level security;
alter table public.seva_entries      enable row level security;
alter table public.mentor_links      enable row level security;
alter table public.comments          enable row level security;
alter table public.comment_reads     enable row level security;

create policy read_own_or_helped on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_active_helper(id));
create policy update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy read_own on public.friend_visibility for select to authenticated
  using (owner_id = (select auth.uid()));
create policy update_own on public.friend_visibility for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- The same pair of policies on each of the five tables that make up a card.
do $$
declare t text;
begin
  foreach t in array array['mala_goals', 'daily_cards', 'reading_entries', 'hearing_entries', 'seva_entries'] loop
    execute format('create policy read_own_or_helped on public.%I for select to authenticated
      using (owner_id = (select auth.uid()) or private.is_active_helper(owner_id))', t);
    execute format('create policy write_own on public.%I for all to authenticated
      using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
  end loop;
end $$;

create policy read_my_links on public.mentor_links for select to authenticated
  using ((select auth.uid()) in (devotee_id, helper_id));

create policy read_own_conversations on public.comments for select to authenticated
  using (owner_id = (select auth.uid())
         or (helper_id = (select auth.uid()) and private.is_active_helper(owner_id)));
create policy add_as_helper on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and helper_id = (select auth.uid()) and private.is_active_helper(owner_id));
create policy reply_as_owner on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and owner_id = (select auth.uid()) and private.may_reply(card_date, helper_id));
create policy delete_owner_or_author on public.comments for delete to authenticated
  using (owner_id = (select auth.uid())
         or (author_id = (select auth.uid()) and private.is_active_helper(owner_id)));

-- The look into comments follows the rules above, so only a comment the reader can see can be marked.
create policy read_own on public.comment_reads for select to authenticated
  using (reader_id = (select auth.uid()));
create policy mark_as_read on public.comment_reads for insert to authenticated
  with check (reader_id = (select auth.uid()) and exists (select 1 from public.comments c where c.id = comment_id));

-- ===== 4. Functions the app calls =====
-- p_photo is a JPEG as base64 text. Null removes the photo.
create function private.set_my_photo(p_photo text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  if p_photo is null then
    delete from public.profile_photos where owner_id = v_me;
    return;
  end if;
  insert into public.profile_photos (owner_id, photo) values (v_me, decode(p_photo, 'base64'))
  on conflict (owner_id) do update set photo = excluded.photo;
end $$;

-- Creates the profile, the privacy settings, all goals and the photo together, or nothing at all.
-- p_goal counts from today. p_past_goals are the goals the phone already had: [{"starts_on": "2026-12-01", "goal": 16}].
create function private.create_profile(p_name text, p_role public.app_role, p_goal smallint, p_time_zone text, p_temple_or_city text, p_past_goals jsonb, p_photo text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); v_today date;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  insert into public.profiles (id, display_name, temple_or_city, role, time_zone)
  values (v_me, p_name, p_temple_or_city, p_role, p_time_zone);
  insert into public.friend_visibility (owner_id) values (v_me);
  v_today := private.sadhana_today(v_me);
  if exists (select 1 from jsonb_array_elements(p_past_goals) g where (g->>'starts_on')::date > v_today) then
    raise exception 'date_in_future';
  end if;
  insert into public.mala_goals (owner_id, starts_on, goal)
    select v_me, (g->>'starts_on')::date, (g->>'goal')::smallint from jsonb_array_elements(p_past_goals) g;
  -- The goal chosen now wins over an older choice of the same day.
  insert into public.mala_goals (owner_id, starts_on, goal) values (v_me, v_today, p_goal)
  on conflict (owner_id, starts_on) do update set goal = excluded.goal;
  perform private.set_my_photo(p_photo);
end $$;

-- The photos of the people on one screen, as base64 text. Someone without a photo, or hidden from the caller, is left out.
create function private.photos_of(p_people uuid[])
returns table (person_id uuid, photo text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if cardinality(p_people) > 50 then raise exception 'too_many_people'; end if;
  return query
    select f.owner_id, translate(encode(f.photo, 'base64'), E'\n', '')
    from public.profile_photos f
    where f.owner_id = any (p_people) and private.may_see(f.owner_id);
end $$;

-- A role change is refused while the person still has devotees the new role could not have, or has asked for one.
-- Requests from others do not count, or a stranger's request could keep somebody from changing their role. answer_link checks the role again.
create function private.change_role(p_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  perform 1 from public.profiles where id = v_me for update;
  if exists (select 1 from public.mentor_links l
             where l.helper_id = v_me and (l.status = 'active' or (l.status = 'pending' and l.requested_by = v_me))
               and not private.can_help(p_role, l.kind)) then
    raise exception 'end_links_first';
  end if;
  update public.profiles set role = p_role where id = v_me;
end $$;

-- Every function that changes or fetches a person's own cards starts here. p_owner is the account whose cards the phone has open.
-- A phone that has just changed to another account would otherwise put the cards of one person into the account of the other.
-- The lock lets two phones of one person take turns, so a card never gets a goal that was replaced a moment earlier.
create function private.take_turn(p_owner uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
begin
  if p_owner is distinct from auth.uid() then raise exception 'wrong_account'; end if;
  perform 1 from public.profiles where id = p_owner for no key update;
  if not found then raise exception 'no_profile'; end if;
  return p_owner;
end $$;

-- One card as JSON, in the form the phone keeps it. The phone knows no seconds in a time of day.
create function private.card_json(p_card public.daily_cards) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'card_date', p_card.card_date, 'mala_goal', p_card.mala_goal, 'rounds', p_card.rounds,
    'wake_time', left(p_card.wake_time::text, 5), 'sleep_time', left(p_card.sleep_time::text, 5),
    'phone_waste_minutes', p_card.phone_waste_minutes, 'no_seva', p_card.no_seva,
    'edited_at', to_char(p_card.edited_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'updated_at', p_card.updated_at,
    'reading', coalesce((select jsonb_agg(jsonb_build_object('minutes', e.minutes, 'book', e.book) order by e.position)
      from public.reading_entries e where e.owner_id = p_card.owner_id and e.card_date = p_card.card_date), '[]'),
    'hearing', coalesce((select jsonb_agg(jsonb_build_object('minutes', e.minutes, 'notes', e.notes, 'link', e.link) order by e.position)
      from public.hearing_entries e where e.owner_id = p_card.owner_id and e.card_date = p_card.card_date), '[]'),
    'seva', coalesce((select jsonb_agg(jsonb_build_object('description', e.description, 'minutes', e.minutes) order by e.position)
      from public.seva_entries e where e.owner_id = p_card.owner_id and e.card_date = p_card.card_date), '[]'));
$$;

-- A goal counts from its first day until the day before the next goal. One that was chosen offline may arrive late and then stands between two others.
-- Returns all goals as they are now, because one of them may have gone.
create function public.set_mala_goal(p_owner uuid, p_goal smallint, p_starts_on date)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_me uuid := private.take_turn(p_owner);
begin
  if p_starts_on > current_date + 1 then raise exception 'date_in_future'; end if;
  -- A goal that starts later than today can only come from a phone whose clock was ahead. It would hide the goal chosen now.
  if p_starts_on >= (select private.sadhana_day(p.time_zone) from public.profiles p where p.id = v_me) then
    delete from public.mala_goals where owner_id = v_me and starts_on > p_starts_on;
  end if;
  insert into public.mala_goals (owner_id, starts_on, goal) values (v_me, p_starts_on, p_goal)
  on conflict (owner_id, starts_on) do update set goal = excluded.goal;
  update public.daily_cards set mala_goal = p_goal, updated_at = now()
  where owner_id = v_me and card_date >= p_starts_on and mala_goal <> p_goal
    and card_date < coalesce((select min(g.starts_on) from public.mala_goals g where g.owner_id = v_me and g.starts_on > p_starts_on), 'infinity');
  return (select jsonb_agg(jsonb_build_object('starts_on', g.starts_on, 'goal', g.goal) order by g.starts_on) from public.mala_goals g where g.owner_id = v_me);
end $$;

-- Saves one whole card, unless the server already has a newer edit. Returns the card as it is stored afterwards, so the phone sees which one won.
create function public.save_card(p_owner uuid, p_date date, p_edited_at timestamptz, p_card jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_me uuid := private.take_turn(p_owner);
  -- The phone keeps milliseconds. With more than that, a card that came back unchanged would look like an older one.
  v_edited timestamptz := date_trunc('milliseconds', least(p_edited_at, now()));
  v_no_seva boolean := coalesce((p_card->>'no_seva')::boolean, false);
  v_goal smallint;
  v_saved boolean;
begin
  if p_date > current_date + 1 then raise exception 'date_in_future'; end if;
  if v_no_seva and jsonb_array_length(coalesce(p_card->'seva', '[]')) > 0 then raise exception 'no_seva_with_entries'; end if;
  -- A new card gets the goal that applied on that date, or before the first goal the first one.
  -- The phone sends a goal only when its card has another one: a card from before the sign-in, or of a day before the first goal.
  -- A card that exists keeps its goal, because an old phone could otherwise bring back an old goal. Only set_mala_goal changes it.
  v_goal := coalesce((p_card->>'mala_goal')::smallint, (
    select g.goal from public.mala_goals g where g.owner_id = v_me
    order by (g.starts_on <= p_date) desc, abs(g.starts_on - p_date) limit 1));

  insert into public.daily_cards as c
    (owner_id, card_date, mala_goal, rounds, wake_time, sleep_time, phone_waste_minutes, edited_at)
  values (v_me, p_date, v_goal, (p_card->>'rounds')::smallint, (p_card->>'wake_time')::time,
          (p_card->>'sleep_time')::time, (p_card->>'phone_waste_minutes')::smallint, v_edited)
  on conflict (owner_id, card_date) do update set
    rounds = excluded.rounds, wake_time = excluded.wake_time, sleep_time = excluded.sleep_time,
    phone_waste_minutes = excluded.phone_waste_minutes, no_seva = false, edited_at = excluded.edited_at, updated_at = now()
  where c.edited_at <= excluded.edited_at
  returning true into v_saved;
  if v_saved is null then return (select private.card_json(c) from public.daily_cards c where c.owner_id = v_me and c.card_date = p_date); end if;

  delete from public.reading_entries where owner_id = v_me and card_date = p_date;
  delete from public.hearing_entries where owner_id = v_me and card_date = p_date;
  delete from public.seva_entries    where owner_id = v_me and card_date = p_date;
  insert into public.reading_entries (owner_id, card_date, position, minutes, book)
    select v_me, p_date, e.n, (e.v->>'minutes')::smallint, e.v->>'book'
    from jsonb_array_elements(coalesce(p_card->'reading', '[]')) with ordinality as e (v, n);
  insert into public.hearing_entries (owner_id, card_date, position, minutes, notes, link)
    select v_me, p_date, e.n, (e.v->>'minutes')::smallint, e.v->>'notes', e.v->>'link'
    from jsonb_array_elements(coalesce(p_card->'hearing', '[]')) with ordinality as e (v, n);
  insert into public.seva_entries (owner_id, card_date, position, description, minutes)
    select v_me, p_date, e.n, e.v->>'description', (e.v->>'minutes')::smallint
    from jsonb_array_elements(coalesce(p_card->'seva', '[]')) with ordinality as e (v, n);
  -- Set last, because it is refused while old seva entries are still there.
  if v_no_seva then
    update public.daily_cards set no_seva = true where owner_id = v_me and card_date = p_date;
  end if;
  return (select private.card_json(c) from public.daily_cards c where c.owner_id = v_me and c.card_date = p_date);
end $$;

-- The person's own cards that changed since the last time, in parts of 200, the longest unchanged first. Without p_since it begins with the first one.
-- The next part starts after the last card of the one before: p_since is its updated_at and p_after its date.
-- A first part goes back five more minutes. updated_at is the moment a save began, so a slow save can be older than a fetch that has already ended.
create function public.my_cards(p_owner uuid, p_since timestamptz default null, p_after date default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_me uuid := private.take_turn(p_owner);
begin
  return (
    select coalesce(jsonb_agg(private.card_json(c) order by c.updated_at, c.card_date), '[]') from (
      select * from public.daily_cards d
      where d.owner_id = v_me and case
        when p_since is null then true
        when p_after is null then d.updated_at >= p_since - interval '5 minutes'
        else (d.updated_at, d.card_date) > (p_since, p_after) end
      order by d.updated_at, d.card_date limit 200) c);
end $$;

-- Comments by the other person that the caller has not read. Runs with the caller's own rights, so it only finds what the caller may read.
create function public.new_comments()
returns table (comment_id uuid, owner_id uuid, card_date date, helper_id uuid, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select c.id, c.owner_id, c.card_date, c.helper_id, c.created_at from public.comments c
  where c.author_id <> auth.uid()
    and not exists (select 1 from public.comment_reads r where r.comment_id = c.id and r.reader_id = auth.uid())
  order by c.created_at desc;
$$;

-- Either side starts a link. p_i_am_devotee says which side the caller is on.
-- A refusal must not tell what a hidden profile hides: the role, or that there is a counsellor. Such a request waits like any other, and answer_link checks the rules.
create function private.request_link(p_other uuid, p_kind public.link_kind, p_i_am_devotee boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_devotee uuid := case when p_i_am_devotee then v_me else p_other end;
  v_helper  uuid := case when p_i_am_devotee then p_other else v_me end;
  v_role public.app_role;
  v_seen boolean;
  v_id uuid;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  -- Locks both people in a fixed order, so two actions at once cannot break the rules.
  perform 1 from public.profiles where id in (v_devotee, v_helper) order by id for update;
  select role into v_role from public.profiles where id = v_helper;
  v_seen := private.may_see(p_other);
  if v_role is null or (not private.can_help(v_role, p_kind) and (v_seen or v_helper = v_me)) then
    raise exception 'helper_role_not_allowed';
  end if;
  if v_seen and not p_i_am_devotee and p_kind = 'counsellor' and exists (
      select 1 from public.mentor_links where devotee_id = v_devotee and kind = 'counsellor' and status = 'active') then
    raise exception 'counsellor_place_taken';
  end if;
  insert into public.mentor_links (devotee_id, helper_id, kind, requested_by)
  values (v_devotee, v_helper, p_kind, v_me) returning id into v_id;
  return v_id;
end $$;

-- Only the side that did not ask can accept or decline. Declining always works. A refusal to accept is only ever about the one who answers, so it tells nobody else anything:
-- the role is that of a helper who was asked, because a helper who asked cannot change the role while the request waits.
create function private.answer_link(p_link uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); l public.mentor_links;
begin
  select * into l from public.mentor_links where id = p_link;
  if l.id is null or v_me is null or v_me not in (l.devotee_id, l.helper_id) or v_me = l.requested_by then
    raise exception 'link_not_found';
  end if;
  perform 1 from public.profiles where id in (l.devotee_id, l.helper_id) order by id for update;
  select * into l from public.mentor_links where id = p_link for update;
  if l.status <> 'pending' then raise exception 'link_not_pending'; end if;
  if not p_accept then
    update public.mentor_links set status = 'declined', closed_at = now(), closed_by = v_me where id = p_link;
    return;
  end if;
  if not private.can_help((select role from public.profiles where id = l.helper_id), l.kind) then
    raise exception 'helper_role_not_allowed';
  end if;
  if l.kind = 'counsellor' then
    -- A request the devotee did not start can never push out the present counsellor.
    if l.requested_by = l.helper_id and exists (
        select 1 from public.mentor_links where devotee_id = l.devotee_id and kind = 'counsellor' and status = 'active') then
      raise exception 'counsellor_place_taken';
    end if;
    -- The change of counsellor is the devotee's choice, whoever answers last.
    update public.mentor_links set status = 'ended', closed_at = now(), closed_by = l.devotee_id
    where devotee_id = l.devotee_id and status = 'active' and (kind = 'counsellor' or helper_id = l.helper_id);
    update public.mentor_links set status = 'cancelled', closed_at = now(), closed_by = l.devotee_id
    where devotee_id = l.devotee_id and status = 'pending' and id <> p_link and ((kind = 'counsellor' and requested_by = l.devotee_id) or helper_id = l.helper_id);
    -- Offers from other helpers go on waiting. If they were closed now, those helpers would learn that this devotee has a counsellor, also when the profile is hidden.
  end if;
  update public.mentor_links set status = 'active', accepted_at = now() where id = p_link;
end $$;

-- Either side can end an active link; the side that asked can cancel a pending one.
create function private.end_link(p_link uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  update public.mentor_links
  set status = case when status = 'active' then 'ended'::public.link_status else 'cancelled'::public.link_status end,
      closed_at = now(), closed_by = v_me
  where id = p_link and v_me in (devotee_id, helper_id)
    and (status = 'active' or (status = 'pending' and requested_by = v_me));
  if not found then raise exception 'link_not_found'; end if;
end $$;

-- Waiting and active links, and for 30 days those that the other person declined or ended. The one who closed a link gets no line about it.
create function private.my_links()
returns table (link_id uuid, i_am_devotee boolean, other_id uuid, other_name text, other_temple_or_city text,
               kind public.link_kind, status public.link_status, i_asked boolean, created_at timestamptz, closed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.id, l.devotee_id = auth.uid(), p.id, p.display_name, case when private.may_see(p.id) then p.temple_or_city end,
    l.kind, l.status, l.requested_by = auth.uid(), l.created_at, l.closed_at
  from public.mentor_links l
  join public.profiles p on p.id = case when l.devotee_id = auth.uid() then l.helper_id else l.devotee_id end
  where auth.uid() in (l.devotee_id, l.helper_id) and (
    l.status in ('pending', 'active')
    or (l.status in ('declined', 'ended') and l.closed_by <> auth.uid() and l.closed_at > now() - interval '30 days'
        -- Out of date once the two have asked again or linked again, or when a mentor became the counsellor.
        and not exists (select 1 from public.mentor_links n
          where n.devotee_id = l.devotee_id and n.helper_id = l.helper_id and n.status in ('pending', 'active')
            and coalesce(n.accepted_at, n.created_at) >= l.closed_at)));
$$;

-- A hidden person shows only the name, except to their active mentors and counsellor. Only names are searched.
create function private.search_people(p_query text)
returns table (person_id uuid, display_name text, temple_or_city text, role public.app_role, mala_streak integer, is_visible boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, case when p.seen then p.temple_or_city end, case when p.seen then p.role end,
    case when p.seen then private.mala_streak(p.id, private.sadhana_today(p.id)) end, p.is_visible
  from (
    select f.*, private.may_see(f.id) as seen from public.profiles f
    where auth.uid() is not null and f.id <> auth.uid() and char_length(btrim(p_query)) >= 2
      and strpos(lower(f.display_name), lower(btrim(p_query))) > 0
    order by f.display_name limit 20
  ) p order by p.display_name;
$$;

-- What a friend may see. A visible profile always shows the streak; the keys of a day are present only when their box is ticked.
create function private.friend_profile(p_person uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles; v public.friend_visibility; v_today date; v_days jsonb; v_out jsonb;
begin
  if auth.uid() is null then return null; end if;
  select * into p from public.profiles where id = p_person;
  if p.id is null then return null; end if;
  v_out := jsonb_build_object('person_id', p.id, 'display_name', p.display_name, 'is_visible', p.is_visible);
  if not p.is_visible then return v_out; end if;
  select * into v from public.friend_visibility where owner_id = p_person;
  v_today := private.sadhana_today(p_person);
  v_out := v_out || jsonb_build_object('role', p.role, 'temple_or_city', p.temple_or_city,
    'mala_streak', private.mala_streak(p_person, v_today));
  if not (v.show_rounds or v.show_reading or v.show_hearing or v.show_seva or v.show_wake_sleep or v.show_phone_waste) then
    return v_out;
  end if;
  select jsonb_agg(
      jsonb_build_object('card_date', c.card_date)
      || case when v.show_rounds then jsonb_build_object('rounds', c.rounds) else '{}' end
      || case when v.show_wake_sleep then jsonb_build_object('wake_time', c.wake_time, 'sleep_time', c.sleep_time) else '{}' end
      || case when v.show_phone_waste then jsonb_build_object('phone_waste_minutes', c.phone_waste_minutes) else '{}' end
      || case when v.show_reading then jsonb_build_object('reading', (select coalesce(jsonb_agg(jsonb_build_object('minutes', r.minutes, 'book', r.book) order by r.position), '[]')
           from public.reading_entries r where r.owner_id = c.owner_id and r.card_date = c.card_date)) else '{}' end
      || case when v.show_hearing then jsonb_build_object('hearing', (select coalesce(jsonb_agg(jsonb_build_object('minutes', h.minutes, 'notes', h.notes, 'link', h.link) order by h.position), '[]')
           from public.hearing_entries h where h.owner_id = c.owner_id and h.card_date = c.card_date)) else '{}' end
      || case when v.show_seva then jsonb_build_object('no_seva', c.no_seva, 'seva', (select coalesce(jsonb_agg(jsonb_build_object('description', s.description, 'minutes', s.minutes) order by s.position), '[]')
           from public.seva_entries s where s.owner_id = c.owner_id and s.card_date = c.card_date)) else '{}' end
      order by c.card_date desc)
    into v_days
  from public.daily_cards c
  where c.owner_id = p_person and c.card_date between v_today - 6 and v_today;
  return v_out || jsonb_build_object('days', coalesce(v_days, '[]'));
end $$;

-- For the owner and their active mentors and counsellor.
create function private.streak_for(p_person uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case when p_person = auth.uid() or private.is_active_helper(p_person) then private.mala_streak(p_person, private.sadhana_today(p_person)) end;
$$;

create function private.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

-- ===== 5. Thin public doors to the private functions =====
create function public.create_profile(p_name text, p_role public.app_role, p_goal smallint, p_time_zone text,
    p_temple_or_city text default null, p_past_goals jsonb default '[]', p_photo text default null) returns void
  language sql security invoker set search_path = '' as $$
    select private.create_profile(p_name, p_role, p_goal, p_time_zone, p_temple_or_city, p_past_goals, p_photo) $$;
create function public.change_role(p_role public.app_role) returns void
  language sql security invoker set search_path = '' as $$ select private.change_role(p_role) $$;
create function public.request_link(p_other uuid, p_kind public.link_kind, p_i_am_devotee boolean) returns uuid
  language sql security invoker set search_path = '' as $$ select private.request_link(p_other, p_kind, p_i_am_devotee) $$;
create function public.answer_link(p_link uuid, p_accept boolean) returns void
  language sql security invoker set search_path = '' as $$ select private.answer_link(p_link, p_accept) $$;
create function public.end_link(p_link uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.end_link(p_link) $$;
create function public.my_links() returns table (link_id uuid, i_am_devotee boolean, other_id uuid, other_name text,
    other_temple_or_city text, kind public.link_kind, status public.link_status, i_asked boolean, created_at timestamptz, closed_at timestamptz)
  language sql stable security invoker set search_path = '' as $$ select * from private.my_links() $$;
create function public.search_people(p_query text) returns table (person_id uuid, display_name text, temple_or_city text,
    role public.app_role, mala_streak integer, is_visible boolean)
  language sql stable security invoker set search_path = '' as $$ select * from private.search_people(p_query) $$;
create function public.friend_profile(p_person uuid) returns jsonb
  language sql stable security invoker set search_path = '' as $$ select private.friend_profile(p_person) $$;
create function public.streak_for(p_person uuid) returns integer
  language sql stable security invoker set search_path = '' as $$ select private.streak_for(p_person) $$;
create function public.set_my_photo(p_photo text) returns void
  language sql security invoker set search_path = '' as $$ select private.set_my_photo(p_photo) $$;
create function public.photos_of(p_people uuid[]) returns table (person_id uuid, photo text)
  language sql stable security invoker set search_path = '' as $$ select * from private.photos_of(p_people) $$;
create function public.delete_my_account() returns void
  language sql security invoker set search_path = '' as $$ select private.delete_my_account() $$;

-- ===== 6. Grants: start from nothing, then open only what the app needs =====
-- Also for everything that later migrations add. Without this, Supabase and Postgres open new tables and functions to callers who are not signed in.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

revoke all on all tables    in schema public  from public, anon, authenticated;
revoke all on all sequences in schema public  from public, anon, authenticated;
revoke all on all functions in schema public  from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on schema private from public, anon;

grant usage on schema private to authenticated;
grant select on all tables in schema public to authenticated;
-- Photos are read and written only through set_my_photo and photos_of.
revoke select on public.profile_photos from authenticated;
grant update (display_name, temple_or_city, is_visible, time_zone) on public.profiles to authenticated;
grant update (show_rounds, show_reading, show_hearing, show_seva, show_wake_sleep, show_phone_waste)
  on public.friend_visibility to authenticated;
grant insert, update, delete on public.mala_goals, public.daily_cards,
  public.reading_entries, public.hearing_entries, public.seva_entries to authenticated;
grant insert (owner_id, card_date, helper_id, author_id, body), delete on public.comments to authenticated;
grant insert on public.comment_reads to authenticated;
grant execute on all functions in schema public to authenticated;
grant execute on function private.one_line(text), private.visible(text), private.sadhana_day(text), private.take_turn(uuid), private.card_json(public.daily_cards), private.is_active_helper(uuid), private.may_reply(date, uuid),
  private.set_my_photo(text), private.photos_of(uuid[]), private.create_profile(text, public.app_role, smallint, text, text, jsonb, text),
  private.change_role(public.app_role), private.request_link(uuid, public.link_kind, boolean),
  private.answer_link(uuid, boolean), private.end_link(uuid), private.my_links(), private.search_people(text),
  private.friend_profile(uuid), private.streak_for(uuid), private.delete_my_account() to authenticated;
