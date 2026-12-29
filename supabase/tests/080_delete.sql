-- supabase/tests/080_delete.sql
-- Deleting an account takes everything of that person with it, and nothing of anybody else.
begin;
select no_plan();
select tests.make_people();
select tests.link_them();
select tests.fill_card(0);
select tests.sees('devotee', format('select public.set_my_photo(%L)', encode('\xffd8ff00'::bytea, 'base64')));
select tests.does('mentor', format('insert into public.comments (owner_id, card_date, helper_id, author_id, body) values (%L, %L, %3$L, %3$L, %L)', tests.id('devotee'), tests.day(), tests.id('mentor'), 'Well done'));
select tests.does('devotee', format('insert into public.comment_reads (comment_id, reader_id) select id, %L from public.comments', tests.id('devotee')));

-- Counts the rows of one person in every table and every column that can name a person.
create function tests.traces(who text) returns text language plpgsql as $$
declare c record; n integer; found text := '';
begin
  for c in select table_name, column_name from information_schema.columns
           where table_schema = 'public' and data_type = 'uuid' and (column_name like '%\_id' or column_name in ('id', 'requested_by', 'closed_by')) order by 1, 2 loop
    execute format('select count(*) from public.%I where %I = $1', c.table_name, c.column_name) into n using tests.id(who);
    if n > 0 then found := found || c.table_name || '.' || c.column_name || ' '; end if;
  end loop;
  return found;
end $$;

select is(tests.traces('devotee'), 'comment_reads.reader_id comments.owner_id daily_cards.owner_id friend_visibility.owner_id hearing_entries.owner_id mala_goals.owner_id mentor_links.devotee_id mentor_links.requested_by profile_photos.owner_id profiles.id reading_entries.owner_id seva_entries.owner_id ', 'before: the devotee is in every table');
select is(tests.sees('devotee', 'select public.delete_my_account()'), '()', 'the devotee deletes the account');
select is(tests.traces('devotee'), '', 'after: no trace in any table');
select is((select count(*)::int from auth.users where id = tests.id('devotee')), 0, 'the sign-in is gone too');
select is((select count(*)::int from public.profiles), 4, 'everybody else is still there');
select is(tests.sees('mentor', 'select display_name from public.profiles'), '("Madhava Das")', 'the mentor keeps the own profile');

select * from finish();
rollback;
