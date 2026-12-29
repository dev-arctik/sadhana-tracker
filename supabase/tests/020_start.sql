-- supabase/tests/020_start.sql
-- The start: an account with its goals and its photo is made in one step or not at all, and what a person may change afterwards.
begin;
select no_plan();
select tests.make_people();

-- A real, very small JPEG begins like this. The database looks at the first bytes and the size only.
create function tests.jpeg(bytes integer) returns text language sql as $$ select encode('\xffd8ff'::bytea || convert_to(repeat('x', bytes - 3), 'UTF8'), 'base64') $$;
create function tests.start(more text) returns text language sql as $$ select tests.sees('newcomer', format('select public.create_profile(%s)', more)) $$;
create function tests.nothing_made() returns boolean language sql as $$ select not exists (select 1 from public.profiles where id = tests.id('newcomer')) $$;

select matches(tests.start($$'X', 'devotee', 16::smallint, 'Asia/Kolkata'$$), '^refused', 'a name of one letter is refused');
select matches(tests.start($$'   X   ', 'devotee', 16::smallint, 'Asia/Kolkata'$$), '^refused', 'spaces do not make a name longer');
select matches(tests.start(format('%L, %L, 16::smallint, %L', repeat('a', 61), 'devotee', 'Asia/Kolkata')), '^refused', 'a name of 61 letters is refused');
select matches(tests.start($$'Nila Dasi', 'admin', 16::smallint, 'Asia/Kolkata'$$), '^refused', 'an unknown role is refused');
select matches(tests.start($$'Nila Dasi', 'devotee', 0::smallint, 'Asia/Kolkata'$$), '^refused', 'a goal of 0 is refused');
select matches(tests.start($$'Nila Dasi', 'devotee', 201::smallint, 'Asia/Kolkata'$$), '^refused', 'a goal of 201 is refused');
select matches(tests.start($$'Nila Dasi', 'devotee', 16::smallint, 'Nowhere/Land'$$), '^refused: time zone', 'an unknown time zone is refused');
select matches(tests.start(format('%L, %L, 16::smallint, %L, %L', 'Nila Dasi', 'devotee', 'Asia/Kolkata', repeat('a', 61))), '^refused', 'a temple or city of 61 letters is refused');
select is(tests.start(format($$'Nila Dasi', 'devotee', 16::smallint, 'Asia/Kolkata', null, '[{"starts_on": "%s", "goal": 16}]'$$, tests.day(-1))), 'refused: date_in_future', 'a goal from tomorrow is refused');
select matches(tests.start(format($$'Nila Dasi', 'devotee', 16::smallint, 'Asia/Kolkata', null, '[]', %L$$, encode('GIF89a and more', 'base64'))), '^refused', 'a photo that is not a JPEG is refused');
select matches(tests.start(format($$'Nila Dasi', 'devotee', 16::smallint, 'Asia/Kolkata', null, '[]', %L$$, tests.jpeg(102401))), '^refused', 'a photo above 100 KB is refused');
select ok(tests.nothing_made(), 'after a refusal nothing is left behind');

select is(tests.start(format($$'  Nila Dasi ', 'mentor', 8::smallint, 'Europe/Berlin', E'  Sri  Dham\nMayapur ', '[{"starts_on": "2026-01-01", "goal": 4}, {"starts_on": "2026-06-01", "goal": 16}]', %L$$, tests.jpeg(102400))), '()', 'a full start is accepted, with a photo of exactly 100 KB');
select is(tests.sees('newcomer', $$select display_name, temple_or_city, role, is_visible, time_zone from public.profiles$$), '("Nila Dasi","Sri Dham Mayapur",mentor,t,Europe/Berlin)', 'the profile is stored tidy');
select is(tests.sees('newcomer', $$select goal from public.mala_goals order by starts_on$$), '(4) (16) (8)', 'the old goals come along and the chosen one is the newest');
select is(tests.sees('newcomer', $$select show_rounds or show_reading or show_hearing or show_seva or show_wake_sleep or show_phone_waste from public.friend_visibility$$), '(f)', 'nothing is shown to friends at first');
select is(tests.sees('newcomer', $$select length(decode(photo, 'base64')) from public.photos_of(array[tests.id('newcomer')])$$), 'refused: permission denied for schema tests', 'the tests themselves are closed to people');
select is(tests.sees('newcomer', format($$select length(decode(photo, 'base64')) from public.photos_of(array[%L::uuid])$$, tests.id('newcomer'))), '(102400)', 'the photo is stored whole');
select matches(tests.start($$'Second Try', 'devotee', 16::smallint, 'Asia/Kolkata'$$), '^refused: duplicate key', 'a second start is refused');

-- The goal chosen today wins over an older choice of today.
select is(tests.sees('newcomer', 'select public.delete_my_account()'), '()', 'the account can be deleted');
select ok(tests.nothing_made(), 'the profile is gone with it');
insert into auth.users (id) values (tests.id('newcomer'));
select is(tests.start(format($$'Nila Dasi', 'devotee', 4::smallint, 'Asia/Kolkata', '   ', '[{"starts_on": "%s", "goal": 16}]'$$, tests.day())), '()', 'an account can start again');
select is(tests.sees('newcomer', 'select goal from public.mala_goals'), '(4)', 'one goal for today, the one chosen last');
select is(tests.sees('newcomer', 'select temple_or_city is null from public.profiles'), '(t)', 'an empty temple or city is stored as nothing');

-- Afterwards.
select is(tests.does('newcomer', $$update public.profiles set display_name = 'Nila Devi Dasi', temple_or_city = ' Pune  East ', is_visible = false, time_zone = 'Asia/Dubai'$$), '1', 'a person can change their own profile');
select is(tests.sees('newcomer', 'select display_name, temple_or_city from public.profiles'), '("Nila Devi Dasi","Pune East")', 'and only their own changes');
select is(tests.sees('stranger', 'select display_name from public.profiles'), '("Sita Dasi")', 'the profile of another person stays as it was');
select matches(tests.does('newcomer', format('update public.profiles set display_name = %L', name)), '^refused', 'a name cannot be ' || what) from (values
  (repeat('a', 61), '61 letters'), ('A' || repeat(' ', 100) || 'b' || repeat('c', 59), 'longer than 60 with spaces in it'), (E'\n\n\n', 'line breaks only'), (repeat(U&'\200B', 5), 'invisible signs only'),
  (repeat(U&'\200D', 5), 'joiners only'), (U&'\00A0\2003\3000', 'special spaces only'), (U&'\3164\3164', 'letters without a shape only'),
  (repeat(U&'\115F', 3), 'U+115F only'), (repeat(U&'\FFA0', 3), 'U+FFA0 only'), (repeat(U&'\034F', 3), 'U+034F only'), (repeat(U&'\FE0F', 3), 'U+FE0F only'), (repeat(U&'\180E', 3), 'U+180E only')) v (name, what);
select is(tests.does('newcomer', format('update public.profiles set display_name = %L, temple_or_city = %L', written, written)) || ' ' ||
    tests.sees('newcomer', 'select array[display_name, temple_or_city] = array[' || quote_literal(kept) || ', ' || quote_literal(kept) || '] from public.profiles'), '1 (t)', 'a name and a place are kept tidy when written with ' || what)
  from (values ('  Damodara' || repeat(' ', 1000000) || 'Das  ', 'Damodara Das', 'a million spaces'), (E'Damodara Das\nYour counsellor', 'Damodara Das Your counsellor', 'a line break'),
    (U&'Damodara\202E\2028Das\FEFF', 'Damodara Das', 'signs that turn the text around'), (U&'\0936\094D\0930\0940 \0915\094D\200D\0937', U&'\0936\094D\0930\0940 \0915\094D\200D\0937', 'a joiner between Hindi letters')) v (written, kept, what);
select matches(tests.does('newcomer', $$update public.profiles set time_zone = 'Nowhere/Land'$$), '^refused: time zone', 'an unknown time zone is refused later too, or the search would fail for everybody');
select matches(tests.does('newcomer', $$update public.profiles set role = 'counsellor'$$), '^refused: permission denied', 'the role cannot be changed past change_role');
select matches(tests.does('newcomer', $$insert into public.profiles (id, display_name) values (gen_random_uuid(), 'Somebody')$$), '^refused: permission denied', 'nobody can write a profile directly');
select matches(tests.does('newcomer', 'delete from public.profiles'), '^refused: permission denied', 'nobody can delete a profile directly');
select is(tests.sees('newcomer', format('select public.set_my_photo(%L)', tests.jpeg(500))), '()', 'a photo can be added later');
select is(tests.sees('newcomer', 'select public.set_my_photo(null)'), '()', 'and removed');
select is((select count(*)::int from public.profile_photos where owner_id = tests.id('newcomer')), 0, 'a removed photo is really gone');

select * from finish();
rollback;
