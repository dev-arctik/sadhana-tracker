-- supabase/tests/010_doors.sql
-- What is open at all: nothing for callers who are not signed in, and only the listed tables and functions for those who are.
begin;
select no_plan();
select tests.make_people();

select is(string_agg(relname, ', '), null, 'every table has row rules switched on')
  from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;

select is(string_agg(relname, ', '), null, 'signed out: no right on any table')
  from pg_class where relnamespace in ('public'::regnamespace, 'private'::regnamespace) and relkind in ('r', 'v', 'm', 'p', 'f')
    and (has_table_privilege('anon', oid, 'select, insert, update, delete, truncate, references, trigger') or has_any_column_privilege('anon', oid, 'select, insert, update, references'));

select is(string_agg(proname, ', '), null, 'signed out: no right on any function')
  from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and has_function_privilege('anon', oid, 'execute')
    and not exists (select 1 from pg_depend d where d.objid = pg_proc.oid and d.deptype = 'e');

select ok(not has_schema_privilege('anon', 'private', 'usage'), 'signed out: the private part is closed');

-- The same once more by trying, so that this does not depend on how Postgres reports rights.
select matches(tests.sees(null, format('select * from public.%I', relname)), '^refused: permission denied', 'signed out: cannot read ' || relname)
  from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname;
select matches(tests.sees(null, call), '^refused: permission denied', 'signed out: cannot call ' || call) from unnest(array[
  $$select public.create_profile('Nobody', 'devotee', 16::smallint, 'Asia/Kolkata')$$, $$select public.set_my_photo(null)$$, $$select * from public.photos_of('{}')$$,
  $$select public.change_role('mentor')$$, $$select public.set_mala_goal(gen_random_uuid(), 1::smallint, current_date)$$, $$select public.save_card(gen_random_uuid(), current_date, now(), '{}')$$, $$select public.my_cards(gen_random_uuid())$$,
  $$select * from public.new_comments()$$, $$select public.request_link(gen_random_uuid(), 'mentor', true)$$, $$select public.answer_link(gen_random_uuid(), true)$$,
  $$select public.end_link(gen_random_uuid())$$, $$select * from public.my_links()$$, $$select * from public.my_devotees()$$, $$select public.cards_of(gen_random_uuid(), current_date, current_date)$$, $$select * from public.search_people('das')$$,
  $$select public.friend_profile(gen_random_uuid())$$, $$select public.streak_for(gen_random_uuid())$$, $$select public.delete_my_account()$$]) call;

-- A new function has to be added here on purpose, together with its own tests.
select is(string_agg(proname, ' ' order by proname),
  'answer_link cards_of change_role create_profile delete_my_account end_link friend_profile my_cards my_devotees my_links new_comments photos_of request_link save_card search_people set_mala_goal set_my_photo streak_for',
  'signed in: only these functions can be called')
  from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('authenticated', oid, 'execute')
    and not exists (select 1 from pg_depend d where d.objid = pg_proc.oid and d.deptype = 'e');

select is(string_agg(proname, ', '), null, 'every function that looks past the row rules is in the private part, with a fixed search path')
  from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and prosecdef
    and (pronamespace = 'public'::regnamespace or not coalesce(proconfig, '{}') @> array['search_path=""'])
    and not exists (select 1 from pg_depend d where d.objid = pg_proc.oid and d.deptype = 'e');

select is(string_agg(who || ' ' || right_, ', '), null, 'signed in: nobody can empty a table or build on it')
  from unnest(array['truncate', 'references', 'trigger']) right_, (select 'authenticated' as who) w, pg_class
  where relnamespace = 'public'::regnamespace and relkind = 'r' and has_table_privilege('authenticated', pg_class.oid, right_);

select matches(tests.sees('stranger', $$select private.mala_streak(tests.id('devotee'), current_date)$$), '^refused: permission denied', 'signed in: the inner streak function is closed');
select matches(tests.sees('stranger', 'select * from public.profile_photos'), '^refused: permission denied', 'signed in: photos cannot be read past photos_of');

-- What a later migration adds stays closed until it opens it on purpose.
create table public.added_later (id integer);
create function public.added_later_too() returns integer language sql as 'select 1';
select ok(not has_table_privilege(who, 'public.added_later', 'select, insert, update, delete'), 'a later table is closed for ' || who) from unnest(array['anon', 'authenticated']) who;
select ok(not has_function_privilege(who, 'public.added_later_too()', 'execute'), 'a later function is closed for ' || who) from unnest(array['anon', 'authenticated']) who;

select * from finish();
rollback;
