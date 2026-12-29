-- supabase/tests/060_friends.sql
-- What people without a link see: the search, the friend profile, the photo and the streak, for a visible and a hidden person.
begin;
select no_plan();
select tests.make_people();
select tests.link_them();
select tests.fill_card(0);
select tests.fill_card(1);
select tests.fill_card(30);
select tests.sees('devotee', format('select public.set_my_photo(%L)', encode('\xffd8ff00'::bytea, 'base64')));

create function tests.finds(who text, words text) returns text language sql as $$ select tests.sees(who, format('select display_name, temple_or_city, role, mala_streak, is_visible from public.search_people(%L)', words)) $$;
create function tests.friend(who text) returns jsonb language plpgsql as $$
declare before text := current_setting('role'); answer jsonb;
begin
  perform tests.become(who);
  answer := public.friend_profile('11111111-1111-4111-8111-111111111111');
  perform set_config('role', before, true);
  return answer;
end $$;
create function tests.keys(v jsonb) returns text language sql as $$ select string_agg(k, ' ' order by k) from jsonb_object_keys(v) k $$;
create function tests.photo(who text) returns text language sql as $$ select tests.sees(who, format('select photo from public.photos_of(array[%L]::uuid[])', tests.id('devotee'))) $$;

-- Visible, no box ticked.
select is(tests.finds('stranger', 'damo'), '("Damodara Das",Pune,devotee,2,t)', 'a visible person is found with temple or city, role and streak');
select is(tests.finds('stranger', 'd'), '', 'one letter finds nobody');
select is(tests.finds('stranger', '   '), '', 'spaces find nobody');
select is(tests.finds('stranger', '%%'), '', 'signs with a meaning in SQL are only signs');
select is(tests.finds('stranger', 'pune'), '', 'the temple or city is not searched');
select is(tests.finds('devotee', 'damo'), '', 'nobody finds themselves');
select is(tests.keys(tests.friend('stranger')), 'display_name is_visible mala_streak person_id role temple_or_city', 'the friend profile has no days while no box is ticked');
select is(tests.photo('stranger'), '(/9j/AA==)', 'the photo of a visible person can be seen');

-- One box at a time.
create function tests.day_keys(box text) returns text language plpgsql as $$
begin
  perform tests.does('devotee', 'update public.friend_visibility set show_rounds = false, show_reading = false, show_hearing = false, show_seva = false, show_wake_sleep = false, show_phone_waste = false');
  perform tests.does('devotee', format('update public.friend_visibility set %I = true', box));
  return tests.keys(tests.friend('stranger') -> 'days' -> 0);
end $$;
select is(tests.day_keys(box), keys, 'only what is ticked: ' || box) from (values ('show_rounds', 'card_date rounds'), ('show_reading', 'card_date reading'), ('show_hearing', 'card_date hearing'),
  ('show_seva', 'card_date no_seva seva'), ('show_wake_sleep', 'card_date sleep_time wake_time'), ('show_phone_waste', 'card_date phone_waste_minutes')) v (box, keys);
select is(jsonb_array_length(tests.friend('stranger') -> 'days'), 2, 'only the last 7 days are shown');
select is(tests.does('stranger', format('update public.friend_visibility set show_rounds = true where owner_id = %L', tests.id('devotee'))), '0', 'nobody ticks a box for another person');

-- Hidden, with a box still ticked.
select is(tests.does('devotee', 'update public.profiles set is_visible = false'), '1', 'the devotee hides');
select is(tests.finds('stranger', 'damo'), '("Damodara Das",,,,f)', 'a hidden person is found by name only');
select is(tests.keys(tests.friend('stranger')), 'display_name is_visible person_id', 'the friend profile has only the name');
select is(tests.photo('stranger'), '', 'the photo cannot be seen');
select is(tests.photo('mentor'), '(/9j/AA==)', 'the active mentor still sees it');
select is(tests.finds('counsellor', 'damo'), '("Damodara Das",Pune,devotee,2,f)', 'the active counsellor still sees all in the search');
select is(tests.sees('other mentor', format($$select public.request_link(%L, 'mentor', false) is not null$$, tests.id('devotee'))), '(t)', 'a hidden person can still be asked');
select is(tests.sees('other mentor', 'select other_name, other_temple_or_city from public.my_links()'), '("Damodara Das",)', 'a waiting request shows the name only');
select is(tests.photo('other mentor'), '', 'and no photo');
select is(tests.sees('devotee', format('select public.end_link(%L)', (select id from public.mentor_links where helper_id = tests.id('mentor')))), '()', 'the devotee ends the mentor');
select is(tests.photo('mentor') || tests.finds('mentor', 'damo'), '("Damodara Das",,,,f)', 'the former mentor sees the name only');

-- The rest.
select is(tests.sees(who, format('select public.streak_for(%L)', tests.id('devotee'))), streak, 'the streak for the ' || who) from (values ('devotee', '(2)'), ('counsellor', '(2)'), ('mentor', '()'), ('stranger', '()')) v (who, streak);
select is(tests.sees('stranger', 'select * from public.photos_of((select array_agg(gen_random_uuid()) from generate_series(1, 51)))'), 'refused: too_many_people', 'at most 50 photos at once');
select is(tests.sees('stranger', 'select public.friend_profile(gen_random_uuid())'), '()', 'an unknown person gives nothing');

select * from finish();
rollback;
