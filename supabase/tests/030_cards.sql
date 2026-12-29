-- supabase/tests/030_cards.sql
-- The daily card and the goals: how they are saved, and who can read and change them.
begin;
select no_plan();
select tests.make_people();
select tests.link_them();
select tests.fill_card(0);
select tests.fill_card(400);

create function tests.save(card jsonb, edited timestamptz default now(), ago integer default 0) returns text language sql as $$
  select tests.sees('devotee', format('select public.save_card(%L, %L, %L)', tests.day(ago), edited, card)) $$;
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
select matches(tests.sees('devotee', $$select public.save_card('4714-11-24 BC', now(), '{"rounds": 200}')$$), '^refused', 'nor through save_card');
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

-- Goals.
select is(tests.sees('devotee', format('select public.set_mala_goal(4::smallint, %L)', tests.day())), '("")', 'the goal can be changed');
select is(tests.sees('devotee', 'select mala_goal from public.daily_cards order by card_date'), '(16) (4)', 'it counts from that day on, old cards keep theirs');
select is(tests.sees('devotee', format('select public.set_mala_goal(8::smallint, %L)', tests.day(5))), 'refused: newer_goal_exists', 'an older goal does not replace a newer one');
select is(tests.sees('devotee', format('select public.set_mala_goal(8::smallint, %L)', tests.day(-2))), 'refused: date_in_future', 'a goal from the day after tomorrow is refused');

select * from finish();
rollback;
