-- supabase/tests/055_devotees.sql
-- What a mentor or counsellor sees of their devotees, a comment that is sent twice, and which closed links are still shown.
begin;
select no_plan();
select tests.make_people();
select tests.link_them();

create function tests.devotees(who text) returns text language sql as $$ select tests.sees(who, 'select devotee_id = tests.id(''devotee''), tests.day() - last_card, mala_streak, days from public.my_devotees()') $$;
create function tests.cards(who text, from_ago integer, to_ago integer) returns text language sql as $$
  select tests.sees(who, format('select coalesce(public.cards_of(%L, %L, %L)::text, ''no link'') as cards', tests.id('devotee'), tests.day(from_ago), tests.day(to_ago))) $$;
create function tests.dates(who text, from_ago integer, to_ago integer) returns text language sql as $$
  select tests.sees(who, format('select tests.day() - (c ->> ''card_date'')::date from jsonb_array_elements(public.cards_of(%L, %L, %L)) with ordinality as a (c, n) order by n', tests.id('devotee'), tests.day(from_ago), tests.day(to_ago))) $$;
-- The people in this file may use the two helpers inside their questions. It is taken back at the end with everything else.
grant usage on schema tests to authenticated;
grant execute on function tests.id(text), tests.day(integer) to authenticated;

-- The list.
select is(tests.devotees('mentor'), '(t,,0,[])', 'a devotee without a card has no last day, no streak and no days');
select tests.fill_card(ago) from unnest(array[1, 2, 7, 8]) ago;
select is(tests.sees('mentor', 'select mala_streak, tests.day() - last_card, jsonb_array_length(days) from public.my_devotees()'), '(2,1,3)', 'the list has the streak, the last day, and the last eight days');
select is(tests.sees('mentor', 'select jsonb_object_keys(days -> 0) from public.my_devotees()'), '(rounds) (card_date) (mala_goal)', 'of these days it has the rounds and the goal, nothing else');
select is(tests.sees('counsellor', 'select count(*) from public.my_devotees()'), '(1)', 'the counsellor has the same devotee');
select is(tests.devotees(who), '', 'the list is empty for the ' || who) from unnest(array['devotee', 'other mentor', 'stranger']) who;
select is(tests.sees('mentor', 'select today = tests.day() from public.my_devotees()'), '(t)', 'today is the day of the devotee');

-- A day that was cleared is no last card, but any single thing is.
select tests.sees('devotee', format('select public.save_card(%L, %L, now(), ''{}'')', tests.id('devotee'), tests.day(0)));
select is(tests.sees('mentor', 'select tests.day() - last_card from public.my_devotees()'), '(1)', 'a cleared day does not count as the last card');
select is(tests.sees('devotee', format('select 1 from public.save_card(%L, %L, now() + interval ''1 second'', %L)', tests.id('devotee'), tests.day(0), card)) || tests.sees('mentor', 'select tests.day() - last_card from public.my_devotees()'), '(1)(0)', 'filled with ' || card)
  from unnest(array['{"rounds": 0}', '{"wake_time": "04:00"}', '{"sleep_time": "21:00"}', '{"phone_waste_minutes": 0}', '{"no_seva": true}', '{"reading": [{"minutes": 5}]}', '{"hearing": [{"minutes": 5}]}', '{"seva": [{"description": "Kitchen"}]}']) card;

-- A person with two links to the same devotee has them once.
select tests.link('counsellor', 'mentor');
select is(tests.sees('counsellor', 'select count(*) from public.my_devotees()'), '(1)', 'a counsellor who is also the mentor sees the devotee once');

-- The full cards.
select is(tests.dates('mentor', 8, 1), '(8) (7) (2) (1)', 'the mentor reads old days too, the oldest first');
select is(tests.dates('mentor', 7, 2), '(7) (2)', 'only between the two days');
select is(tests.sees('mentor', format('select c #>> ''{hearing,0,notes}'', c #>> ''{seva,0,description}'', c ->> ''wake_time'' from jsonb_array_elements(public.cards_of(%L, %L, %L)) c', tests.id('devotee'), tests.day(2), tests.day(2))), '("On humility",Kitchen,04:15)', 'with notes and times');
select is(tests.cards('mentor', 6, 4), '([])', 'days without a card give an empty list');
select is(tests.cards(who, 8, 0), '("no link")', 'nothing at all for the ' || who) from unnest(array['other mentor', 'stranger', 'devotee']) who;
select matches(tests.does('mentor', format('update public.daily_cards set rounds = 1 where owner_id = %L', tests.id('devotee'))), '^0$', 'the mentor cannot change a card');

-- A comment sent twice.
create function tests.sends(who text, words text, id text default 'aaaaaaaa-0000-4000-8000-000000000001') returns text language sql as $$
  select tests.does(who, format('insert into public.comments (id, owner_id, card_date, helper_id, author_id, body) values (%L, %L, %L, %L, %L, %L)', id, tests.id('devotee'), tests.day(1), tests.id('mentor'), tests.id(who), words)) $$;
select is(tests.sends('mentor', 'Very good'), '1', 'the app chooses the id of a comment');
select matches(tests.sends('mentor', 'Very good'), '^refused: duplicate key', 'the same comment is refused the second time');
select matches(tests.sends('devotee', 'Mine'), '^refused: duplicate key', 'nobody can write over it with the same id');
select is(tests.sees('mentor', 'select body from public.comments'), '("Very good")', 'so it is there once');
select matches(tests.sends('other mentor', 'x', 'aaaaaaaa-0000-4000-8000-000000000002'), '^refused: new row violates', 'an own id opens no door');
select matches(tests.does('mentor', $$update public.comments set id = gen_random_uuid()$$), '^refused: permission denied', 'an id stays');

-- After the end.
create function tests.lines_of(who text) returns text language sql as $$ select tests.sees(who, $q$select kind, status from public.my_links() where other_id in (tests.id('mentor'), tests.id('devotee')) and closed_at is not null$q$) $$;
create function tests.age(p_link uuid, asked integer, ended integer) returns void language sql as $$
  update public.mentor_links set created_at = now() - make_interval(hours => asked), accepted_at = accepted_at - make_interval(hours => asked), closed_at = now() - make_interval(hours => ended) where id = p_link $$;
create temp table first_link as select id from public.mentor_links where helper_id = tests.id('mentor');
select tests.sees('mentor', format('select public.end_link(%L)', (select id from first_link)));
select tests.age((select id from first_link), 9, 8);
select is(tests.devotees('mentor'), '', 'after the end the devotee is gone from the list');
select is(tests.cards('mentor', 8, 0), '("no link")', 'and all cards are closed');
select is(tests.lines_of('devotee'), '(mentor,ended)', 'the devotee sees that the mentor ended the link');

-- They link once more, and this time the devotee ends it.
create temp table second_link as select tests.link('mentor', 'mentor') as id;
select is(tests.lines_of('devotee'), '', 'a new link takes the old line away');
select tests.sees('devotee', format('select public.end_link(%L)', (select id from second_link)));
select tests.age((select id from second_link), 6, 5);
select is(tests.lines_of('devotee'), '', 'and it does not come back when the devotee ends the new one');
select is(tests.lines_of('mentor'), '(mentor,ended)', 'the mentor sees only the newest end');

select * from finish();
rollback;
