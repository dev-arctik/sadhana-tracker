-- supabase/tests/030_cards.sql
-- The daily card and the goals: how they are saved, and who can read and change them.
begin;
select no_plan();
select tests.make_people();
select tests.link_them();
select tests.fill_card(0);
select tests.fill_card(400);

-- (t) when this card was stored, (f) when the server kept a newer one, or the refusal.
create function tests.save(card jsonb, edited timestamptz default now(), ago integer default 0) returns text language sql as $$
  select tests.sees('devotee', format('select (public.save_card(%L, %L, %L, %L)->>''edited_at'')::timestamptz <= %3$L::timestamptz', tests.id('devotee'), tests.day(ago), edited, card)) $$;
create function tests.count_all(who text) returns text language sql as $$
  select string_agg(t || ' ' || tests.sees(who, format('select count(*) from public.%I where owner_id = %L', t, tests.id('devotee'))), ', ')
  from unnest(array['daily_cards', 'reading_entries', 'hearing_entries', 'seva_entries', 'mala_goals']) t $$;

-- Reading.
select is(tests.count_all('devotee'), 'daily_cards (2), reading_entries (2), hearing_entries (2), seva_entries (2), mala_goals (1)', 'the owner reads everything');
select is(tests.count_all(who), tests.count_all('devotee'), 'the active ' || who || ' reads everything, old cards too') from unnest(array['mentor', 'counsellor']) who;
select is(tests.count_all(who), 'daily_cards (0), reading_entries (0), hearing_entries (0), seva_entries (0), mala_goals (0)', 'the ' || who || ' without a link reads nothing') from unnest(array['other mentor', 'stranger']) who;
select is(tests.sees('mentor', format('select display_name from public.profiles where id = %L', tests.id('devotee'))), '("Damodara Das")', 'the mentor reads the profile');
select is(tests.sees('devotee', format('select display_name from public.profiles where id = %L', tests.id('mentor'))), '', 'a link works in one direction only: the devotee does not read the mentor');
select is(tests.sees(who, format('select display_name from public.profiles where id = %L', tests.id('devotee'))), '', 'the ' || who || ' does not read the profile') from unnest(array['other mentor', 'stranger']) who;
select is(tests.sees(who, format('select * from public.friend_visibility where owner_id = %L', tests.id('devotee'))), '', 'the ' || who || ' does not see which boxes are ticked') from unnest(array['mentor', 'counsellor', 'stranger']) who;

-- Changing what belongs to somebody else.
select is(tests.does(who, format('update public.%I set %s where owner_id = %L', t, change, tests.id('devotee'))), '0', 'the ' || who || ' cannot change ' || t)
  from unnest(array['mentor', 'counsellor', 'stranger']) who, (values ('daily_cards', 'rounds = 1'), ('reading_entries', 'minutes = 1'), ('hearing_entries', 'minutes = 1'), ('seva_entries', 'minutes = 1'), ('mala_goals', 'goal = 1'), ('friend_visibility', 'show_rounds = true')) v (t, change);
select is(tests.does(who, format('delete from public.%I where owner_id = %L', t, tests.id('devotee'))), '0', 'the ' || who || ' cannot delete ' || t)
  from unnest(array['mentor', 'counsellor', 'stranger']) who, unnest(array['daily_cards', 'reading_entries', 'hearing_entries', 'seva_entries', 'mala_goals']) t;
select matches(tests.does('mentor', format('insert into public.daily_cards (owner_id, card_date, mala_goal, edited_at) values (%L, %L, 16, now())', tests.id('devotee'), tests.day(3))), '^refused: new row violates', 'a mentor cannot add a card for a devotee');
select matches(tests.does('mentor', format('insert into public.mala_goals (owner_id, starts_on, goal) values (%L, %L, 1)', tests.id('devotee'), tests.day(3))), '^refused: new row violates', 'a mentor cannot add a goal for a devotee');
select matches(tests.does('stranger', format('update public.mala_goals set owner_id = %L', tests.id('devotee'))), '^refused: new row violates', 'nobody can give their own goal to another person');

-- Saving.
select is(tests.save('{"rounds": 12, "no_seva": true}'), '(t)', 'a newer card replaces the whole old one');
select is(tests.sees('devotee', format('select rounds, wake_time, phone_waste_minutes, no_seva, mala_goal from public.daily_cards where card_date = %L', tests.day())), '(12,,,t,16)', 'what is missing in the new card is empty again');
select is(tests.sees('devotee', format('select 1 from public.reading_entries where card_date = %1$L union all select 1 from public.hearing_entries where card_date = %1$L union all select 1 from public.seva_entries where card_date = %1$L', tests.day())), '', 'the old entries are gone');
select is(tests.save('{"rounds": 5}', now() - interval '1 hour'), '(f)', 'an older card is not taken');
select is(tests.sees('devotee', format('select rounds from public.daily_cards where card_date = %L', tests.day())), '(12)', 'and changes nothing');
select is(tests.save('{"rounds": 13}', now() + interval '1 year'), '(t)', 'a phone with a clock in the future can save');
select is(tests.save('{"rounds": 14}', now()), '(t)', 'and does not block later cards');
select is(tests.save('{"no_seva": true, "seva": [{"description": "Kitchen"}]}'), 'refused: no_seva_with_entries', '"no seva" together with seva is refused');
select matches(tests.save(format('{"seva": [{"description": "%s"}]}', text)::jsonb), '^refused: .*seva_entries', 'seva needs words that can be seen, not ' || what)
  from (values ('  ', 'only spaces'), ('\n\n', 'only line breaks'), ('\u200b', 'an invisible sign'), ('\u200d\ufe0f', 'only joiners')) v (text, what);
select is(tests.save('{"seva": [{"description": "Kitchen"}]}'), '(t)', 'seva without a time is allowed');
select is(tests.does('devotee', format('update public.daily_cards set no_seva = true where card_date = %L', tests.day())), 'refused: no_seva_with_entries', 'also not by writing past save_card');
select is(tests.save('{"rounds": 1}', now(), -2), 'refused: date_in_future', 'a card of the day after tomorrow is refused');
select matches(tests.save(card::jsonb), '^refused', 'refused: ' || left(card, 60)) from unnest(array[
  '{"rounds": 501}', '{"rounds": -1}', '{"phone_waste_minutes": 1441}', '{"wake_time": "25:00"}', '{"reading": [{"minutes": 1441}]}', '{"reading": [{"book": "Without a time"}]}',
  '{"hearing": [{"minutes": 5, "link": "javascript:alert(1)"}]}', '{"seva": [{"description": "  "}]}', format('{"seva": [{"description": "a%s"}]}', repeat(' ', 300)),
  (select jsonb_build_object('reading', jsonb_agg('{"minutes": 1}'::jsonb))::text from generate_series(1, 21)), format('{"hearing": [{"minutes": 5, "notes": "%s"}]}', repeat('a', 2001))]) card;
select is(tests.sees('devotee', format('select description from public.seva_entries where card_date = %L', tests.day())), '(Kitchen)', 'after a refusal the card is as it was');

select matches(tests.does('devotee', format('insert into public.daily_cards (owner_id, card_date, mala_goal, rounds, edited_at) values (%L, %L, 1, 1, now())', tests.id('devotee'), day)), '^refused', 'a card cannot have the date ' || day)
  from unnest(array['4714-11-24 BC', '-infinity', 'infinity', '1999-12-31', '2100-01-02']) day;
select matches(tests.sees('devotee', $$select public.save_card(tests.id('devotee'), '4714-11-24 BC', now(), '{"rounds": 200}')$$), '^refused', 'nor through save_card');
select matches(tests.does('devotee', format('insert into public.mala_goals (owner_id, starts_on, goal) values (%L, %L, 1)', tests.id('devotee'), day)), '^refused', 'a goal cannot start on ' || day)
  from unnest(array['4714-11-24 BC', '-infinity', 'infinity']) day;
select is(tests.sees('stranger', $$select mala_streak from public.search_people('damo')$$), '(0)', 'and the search of other people still works');

select matches(tests.save(format('{"%s": "24:00"}', field)::jsonb), '^refused', field || ' cannot be 24:00') from unnest(array['wake_time', 'sleep_time']) field;
select matches(tests.does('devotee', format('update public.daily_cards set %I = ''24:00'' where card_date = %L', field, tests.day())), '^refused', field || ' cannot be 24:00 by a direct write either')
  from unnest(array['wake_time', 'sleep_time']) field;
select is(tests.save('{"wake_time": "00:00", "sleep_time": "23:59"}'), '(t)', 'the first and the last minute of a day are allowed');

-- The goal of a card.
create function tests.goal_of(ago integer) returns text language sql as $$
  select tests.sees('devotee', format('select mala_goal from public.daily_cards where card_date = %L', tests.day(ago))) $$;
select is(tests.save('{"rounds": 8, "mala_goal": 8}', now(), 20), '(t)', 'a new card can bring its goal');
select is(tests.goal_of(20), '(8)', 'and keeps it, although the goal of that day was 16');
select is(tests.save('{"rounds": 9, "mala_goal": 4}', now(), 20), '(t)', 'a card that exists can be saved with another goal in it');
select is(tests.goal_of(20), '(8)', 'but its goal stays');
select is(tests.save('{"rounds": 9}', now(), 21), '(t)', 'a new card without a goal can be saved');
select is(tests.goal_of(21), '(16)', 'and gets the goal of that day');
select matches(tests.save(format('{"mala_goal": %s}', goal)::jsonb, now(), 22), '^refused', 'a goal of ' || goal || ' is refused') from unnest(array['0', '201', '"many"']) goal;
select is(tests.does('devotee', format('delete from public.daily_cards where card_date in (%L, %L)', tests.day(20), tests.day(21))), '2', 'these cards go again');

-- Goals. Each step looks at the cards of today, 5, 10 and 15 days ago, from the oldest on.
create function tests.set_goal(goal integer, ago integer) returns text language sql as $$
  select tests.sees('devotee', format('select (select string_agg(%L::date - (g->>''starts_on'')::date || '':'' || (g->>''goal''), '' '') from jsonb_array_elements(public.set_mala_goal(%L, %s::smallint, %L)) g)', tests.day(), tests.id('devotee'), goal, tests.day(ago))) $$;
create function tests.goals_on_cards() returns text language sql as $$
  select string_agg(c.mala_goal::text, ' ' order by c.card_date) from public.daily_cards c where c.owner_id = tests.id('devotee') and c.card_date >= tests.day(15) $$;
select is(string_agg(tests.save('{"rounds": 1}', now(), ago), ''), '(t)(t)(t)', 'three older cards are there') from unnest(array[5, 10, 15]) ago;
update public.daily_cards set updated_at = now() - interval '1 day' where owner_id = tests.id('devotee');
select is(tests.set_goal(goal, ago) || ' ' || tests.goals_on_cards(), expected, what) from (values
  (4, 0, '(0:4) 16 16 16 4', 'a goal counts from its day on, older cards keep theirs'),
  (8, 10, '("10:8 0:4") 16 8 8 4', 'an older goal that arrives late counts until the next one starts'),
  (12, 5, '("10:8 5:12 0:4") 16 8 12 4', 'also between two others'),
  (9, 10, '("10:9 5:12 0:4") 16 9 12 4', 'a goal can be changed again, and only its own days change'),
  (20, -1, '("10:9 5:12 0:4 -1:20") 16 9 12 4', 'a phone east of here can already have tomorrow'),
  (7, 10, '("10:7 5:12 0:4 -1:20") 16 7 12 4', 'an older goal does not remove a later one'),
  (6, 0, '("10:7 5:12 0:6") 16 7 12 6', 'a goal of today removes one that has not started yet')) v (goal, ago, expected, what);
select is((select string_agg((updated_at = now())::text, ' ' order by card_date) from public.daily_cards where owner_id = tests.id('devotee')), 'false false true true true', 'only the cards that changed are fetched again');
update public.daily_cards set updated_at = now() - interval '1 day' where owner_id = tests.id('devotee');
select is(tests.set_goal(6, 0), '("10:7 5:12 0:6")', 'the same goal can be sent again');
select is((select bool_or(updated_at = now()) from public.daily_cards where owner_id = tests.id('devotee')), false, 'and then no card has to be fetched');
select is(tests.set_goal(8, -2), 'refused: date_in_future', 'a goal from the day after tomorrow is refused');

-- What the phone gets back.
select is(tests.sees('devotee', format($$select c - 'updated_at' - 'edited_at' - 'card_date' from public.save_card(%L, %L, now(), '{"rounds": 3, "wake_time": "04:30:00", "reading": [{"minutes": 5, "book": "b"}, {"minutes": 1}], "seva": [{"description": "s"}]}') c$$, tests.id('devotee'), tests.day(30))),
  '("' || replace($${"seva": [{"minutes": null, "description": "s"}], "rounds": 3, "hearing": [], "no_seva": false, "reading": [{"book": "b", "minutes": 5}, {"book": null, "minutes": 1}], "mala_goal": 7, "wake_time": "04:30", "sleep_time": null, "phone_waste_minutes": null}$$, '"', '""') || '")', 'a saved card comes back whole, with short times');
select is(tests.sees('devotee', format($$select c->>'rounds', c->>'edited_at' from public.save_card(%L, %L, '2020-01-01', '{"rounds": 99}') c$$, tests.id('devotee'), tests.day(30))),
  format('(3,%s)', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), 'when an older one is sent, the newer one comes back');
select tests.save('{"rounds": 4}', '2026-01-01 10:00:00.123456+00', 31);
select is(tests.sees('devotee', format($$select c->>'rounds', c->>'edited_at' from public.save_card(%L, %L, '2026-01-01T10:00:00.123Z', '{"rounds": 5}') c$$, tests.id('devotee'), tests.day(31))), '(5,2026-01-01T10:00:00.123Z)', 'the time of an edit is kept as exactly as on the phone');
select matches(tests.sees('mentor', format(call, tests.id('devotee'))), '^refused: wrong_account', 'the phone of another account is refused: ' || call) from unnest(array[
  $$select public.save_card(%L, '2026-01-01', now(), '{}')$$, $$select public.set_mala_goal(%L, 1::smallint, '2026-01-01')$$, $$select public.my_cards(%L)$$]) call;
select matches(tests.sees('newcomer', format('select public.my_cards(%L)', tests.id('newcomer'))), '^refused: no_profile', 'nothing works before the start is finished');

-- Fetching in parts. All cards of the stranger were changed at the same moment, as after a new goal.
insert into public.daily_cards (owner_id, card_date, mala_goal, edited_at, updated_at)
  select tests.id('stranger'), date '2024-01-01' + n, 16, now(), now() - interval '1 hour' from generate_series(1, 450) n;
create temp table parts (n integer, part jsonb); grant all on parts to authenticated;
select tests.does('stranger', format('insert into parts select 1, public.my_cards(%L)', tests.id('stranger')));
select tests.does('stranger', format('insert into parts select %s, public.my_cards(%L, (part->-1->>''updated_at'')::timestamptz, (part->-1->>''card_date'')::date) from parts where n = %s', n, tests.id('stranger'), n - 1)) from generate_series(2, 4) n;
select is((select string_agg(jsonb_array_length(part)::text, ' ' order by n) from parts), '200 200 50 0', 'many cards come in parts, also with the same time of change');
select is((select count(distinct c->>'card_date') from parts, jsonb_array_elements(part) c), 450::bigint, 'and each card comes');
update public.daily_cards set updated_at = case extract(day from card_date) when 2 then now() - interval '4 minutes' when 3 then now() - interval '6 minutes' else now() - interval '1 day' end
  where owner_id = tests.id('stranger') and card_date < '2024-02-01';
update public.daily_cards set updated_at = now() - interval '1 day' where owner_id = tests.id('stranger') and card_date >= '2024-02-01';
select is(tests.sees('stranger', format($$select c->>'card_date' from jsonb_array_elements(public.my_cards(%L, now())) c$$, tests.id('stranger'))), '(2024-01-02)', 'a save that ended late is still fetched, one from before that is not');

select * from finish();
rollback;
