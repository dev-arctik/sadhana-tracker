-- supabase/migrations/20261230120000_devotees_and_comments.sql
-- What a mentor or counsellor needs to follow their devotees: the list with the last days, and the full cards of one devotee. Comments get an id from the app.
-- It also corrects which closed links are still shown. The tests are in supabase/tests/055_devotees.sql. Once this has run on the real server, never change it.

-- ===== 1. My devotees =====
-- Clearing a day leaves its card behind, so a card alone does not mean that something was filled in.
create function private.is_filled(p_card public.daily_cards) returns boolean
language sql stable security invoker set search_path = '' as $$
  select p_card.rounds is not null or p_card.wake_time is not null or p_card.sleep_time is not null or p_card.phone_waste_minutes is not null or p_card.no_seva
    or exists (select 1 from public.reading_entries e where e.owner_id = p_card.owner_id and e.card_date = p_card.card_date)
    or exists (select 1 from public.hearing_entries e where e.owner_id = p_card.owner_id and e.card_date = p_card.card_date)
    or exists (select 1 from public.seva_entries e where e.owner_id = p_card.owner_id and e.card_date = p_card.card_date);
$$;

-- One row for each devotee of the caller. today is the day where the devotee is, which can be another one than where the caller is.
-- days has the rounds of the last eight days, so that seven are there even when the caller's day is one behind.
create function private.my_devotees()
returns table (devotee_id uuid, today date, last_card date, mala_streak integer, days jsonb)
language sql stable security definer set search_path = '' as $$
  select d.id, t.today,
    (select c.card_date from public.daily_cards c where c.owner_id = d.id and private.is_filled(c) order by c.card_date desc limit 1),
    private.mala_streak(d.id, t.today),
    (select coalesce(jsonb_agg(jsonb_build_object('card_date', c.card_date, 'rounds', c.rounds, 'mala_goal', c.mala_goal) order by c.card_date), '[]')
      from public.daily_cards c where c.owner_id = d.id and c.card_date >= t.today - 7 and c.rounds is not null)
  from (select distinct l.devotee_id as id from public.mentor_links l where l.helper_id = auth.uid() and l.status = 'active') d
  cross join lateral (select private.sadhana_today(d.id) as today) t;
$$;

create function public.my_devotees() returns table (devotee_id uuid, today date, last_card date, mala_streak integer, days jsonb)
  language sql stable security invoker set search_path = '' as $$ select * from private.my_devotees() $$;

-- The full cards of a devotee between two days. Null means that there is no link any more, and an empty list that nothing was filled in.
create function public.cards_of(p_person uuid, p_from date, p_to date) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when private.is_active_helper(p_person) then (
    select coalesce(jsonb_agg(private.card_json(c) order by c.card_date), '[]') from (
      select * from public.daily_cards d where d.owner_id = p_person and d.card_date between p_from and p_to order by d.card_date limit 31) c) end;
$$;

-- ===== 2. Comments =====
-- The app chooses the id. When the answer to a sent comment is lost, it sends the same one again, and the second is refused instead of appearing twice.
grant insert (id) on public.comments to authenticated;

-- ===== 3. Closed links =====
-- A closed link is out of date as soon as the two have asked or linked again, also when the newer link is closed by now. Before, the older line came back then.
create or replace function private.my_links()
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
        and not exists (select 1 from public.mentor_links n
          where n.devotee_id = l.devotee_id and n.helper_id = l.helper_id and n.id <> l.id
            and coalesce(n.accepted_at, n.created_at) >= l.closed_at)));
$$;

-- ===== 4. Grants =====
grant execute on function private.my_devotees(), public.my_devotees(), public.cards_of(uuid, date, date) to authenticated;
