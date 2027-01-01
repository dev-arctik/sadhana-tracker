-- dev/backup-people.sql
-- Fills the throwaway database of dev/test-backup.sh with people who use every table, through the functions of the app. Needs supabase/tests/000_helpers.sql.
begin;
select tests.make_people();
select tests.link_them();
select tests.fill_card(ago) from generate_series(0, 3) ago;
select tests.sees('devotee', format('select public.set_my_photo(%L)', encode('\xffd8ff00'::bytea, 'base64')));
-- Letters that a copy could break: several lines, the sign that ends a table in the dump, Hindi and an emoji.
select tests.does('mentor', format('insert into public.comments (owner_id, card_date, helper_id, author_id, body) values (%L, %L, %3$L, %3$L, %L)',
  tests.id('devotee'), tests.day(), tests.id('mentor'), E'Well done\n\\.\n\t"हरे कृष्ण" 🙏 C:\\new'));
select tests.does('devotee', format('insert into public.comment_reads (comment_id, reader_id) select id, %L from public.comments', tests.id('devotee')));
-- The part of an account by which Google's answer finds the same person again. Without it everybody would start as somebody new.
update auth.users set email = id || '@example.com';
insert into auth.identities (provider_id, user_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  select 'google-' || id, id, 'google', jsonb_build_object('sub', 'google-' || id, 'email', email), now(), now(), now() from auth.users;
commit;

-- A table that nobody is in would prove nothing.
do $$
declare t text; n bigint;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('select count(*) from public.%I', t) into n;
    if n = 0 then raise exception 'No test person uses the table %.', t; end if;
  end loop;
end $$;
