-- supabase/tests/000_helpers.sql
-- Runs first and stays for the files after it: lets a test act as one person, or as a caller who is not signed in. Only ever in a test database.
create extension if not exists pgtap with schema extensions;
create schema tests;

-- The people in all tests. "devotee" has "mentor" and "counsellor" once tests.link_them() has run. The other two have no link with the devotee.
create function tests.id(who text) returns uuid language sql immutable as $$
  select (jsonb_build_object(
    'devotee', '11111111-1111-4111-8111-111111111111', 'mentor', '22222222-2222-4222-8222-222222222222',
    'counsellor', '33333333-3333-4333-8333-333333333333', 'other mentor', '44444444-4444-4444-8444-444444444444',
    'stranger', '55555555-5555-4555-8555-555555555555', 'newcomer', '66666666-6666-4666-8666-666666666666') ->> who)::uuid
$$;

-- The sadhana day in India, some days ago.
create function tests.day(ago integer default 0) returns date language sql stable as $$
  select ((now() at time zone 'Asia/Kolkata') - interval '2 hours')::date - ago
$$;

-- From here on the database treats the test as this person. Null means nobody is signed in.
create function tests.become(who text) returns void language plpgsql as $$
begin
  if who is not null and tests.id(who) is null then raise exception 'There is no "%" in the tests.', who; end if;
  perform set_config('request.jwt.claims', case when who is null then '{"role": "anon"}' else jsonb_build_object('sub', tests.id(who), 'role', 'authenticated')::text end, true);
  perform set_config('role', case when who is null then 'anon' else 'authenticated' end, true);
end $$;

-- What a person gets for a query, all rows as one text. A refusal comes back as text too. An empty text means no rows.
create function tests.sees(who text, query text) returns text language plpgsql as $$
declare before text := current_setting('role'); answer text;
begin
  perform tests.become(who);
  execute format('select coalesce(string_agg(x::text, '' ''), '''') from (%s) x', query) into answer;
  perform set_config('role', before, true);
  return answer;
exception when others then
  return 'refused: ' || sqlerrm;
end $$;

-- How many rows a person changes with a command, or the refusal. A refused command changes nothing.
create function tests.does(who text, command text) returns text language plpgsql as $$
declare before text := current_setting('role'); changed integer;
begin
  perform tests.become(who);
  execute command;
  get diagnostics changed = row_count;
  perform set_config('role', before, true);
  return changed::text;
exception when others then
  return 'refused: ' || sqlerrm;
end $$;

create function tests.make_people() returns void language plpgsql as $$
declare p record; answer text;
begin
  insert into auth.users (id) select tests.id(w) from unnest(array['devotee', 'mentor', 'counsellor', 'other mentor', 'stranger', 'newcomer']) w;
  for p in select * from (values
      ('devotee', 'Damodara Das', 'devotee', 'Pune'), ('mentor', 'Madhava Das', 'mentor', 'Mayapur'), ('counsellor', 'Keshava Das', 'counsellor', null),
      ('other mentor', 'Other Das', 'mentor', null), ('stranger', 'Sita Dasi', 'devotee', null)) v (who, name, role, place) loop
    answer := tests.sees(p.who, format('select public.create_profile(%L, %L, 16::smallint, ''Asia/Kolkata'', %L)', p.name, p.role, p.place));
    if answer like 'refused%' then raise exception '%: %', p.who, answer; end if;
  end loop;
end $$;

-- The devotee asks and the other person accepts, through the same functions as the app.
create function tests.link(helper text, kind text) returns uuid language plpgsql as $$
declare link uuid; answer text;
begin
  link := btrim(tests.sees('devotee', format('select public.request_link(%L, %L, true)', tests.id(helper), kind)), '()')::uuid;
  answer := tests.sees(helper, format('select public.answer_link(%L, true)', link));
  if answer like 'refused%' then raise exception '%', answer; end if;
  return link;
end $$;

create function tests.link_them() returns void language sql as $$
  select tests.link('mentor', 'mentor'); select tests.link('counsellor', 'counsellor');
$$;

-- A full card of the devotee, saved the way the app does it.
create function tests.fill_card(ago integer default 0) returns void language plpgsql as $$
declare answer text;
begin
  answer := tests.sees('devotee', format($q$select public.save_card(%L, %L, now(), '{"rounds": 16, "wake_time": "04:15", "sleep_time": "21:30", "phone_waste_minutes": 30,
    "reading": [{"minutes": 45, "book": "Bhagavad-gita"}], "hearing": [{"minutes": 20, "notes": "On humility"}], "seva": [{"description": "Kitchen", "minutes": 60}]}')$q$, tests.id('devotee'), tests.day(ago)));
  if answer like 'refused%' then raise exception '%', answer; end if;
end $$;

select no_plan();
select is(tests.sees(null, 'select auth.uid()'), '()', 'a test can act as somebody who is not signed in');
select is(tests.sees('mentor', 'select auth.uid()'), '(22222222-2222-4222-8222-222222222222)', 'a test can act as one person');
select isnt(current_user::text, 'authenticated', 'afterwards the test is itself again');
select * from finish();
