-- supabase/tests/050_comments.sql
-- Comments on a card: a conversation belongs to the card's owner and one mentor or counsellor, and nobody else ever sees it.
begin;
select no_plan();
select tests.make_people();
select tests.link_them();
select tests.fill_card(0);
select tests.fill_card(1);

create function tests.says(who text, helper text, words text, author text default null, ago integer default 0) returns text language sql as $$
  select tests.does(who, format('insert into public.comments (owner_id, card_date, helper_id, author_id, body) values (%L, %L, %L, %L, %L)', tests.id('devotee'), tests.day(ago), tests.id(helper), tests.id(coalesce(author, who)), words)) $$;
create function tests.reads(who text) returns text language sql as $$ select tests.sees(who, 'select body from public.comments order by body') $$;
create function tests.marks(who text, words text) returns text language sql as $$
  select tests.does(who, format('insert into public.comment_reads (comment_id, reader_id) values (%L, %L)', (select id from public.comments where body = words), tests.id(who))) $$;

select matches(tests.says('devotee', 'mentor', 'Hello?'), '^refused: new row violates', 'the owner cannot start a conversation');
select is(tests.says('mentor', 'mentor', 'm1'), '1', 'the mentor can write');
select is(tests.says('counsellor', 'counsellor', 'c1'), '1', 'the counsellor can write');
select is(tests.says('devotee', 'mentor', 'm2'), '1', 'the owner can reply to the mentor');
select matches(tests.says('devotee', 'mentor', 'x', null, 1), '^refused: new row violates', 'but not on a day without a comment');
select matches(tests.says(who, who, 'x'), '^refused: new row violates', 'the ' || who || ' cannot write') from unnest(array['other mentor', 'stranger']) who;
select matches(tests.says('mentor', 'mentor', 'x', 'devotee'), '^refused: new row violates', 'nobody can write in the name of the owner');
select matches(tests.says('mentor', 'counsellor', 'x', 'counsellor'), '^refused: new row violates', 'nor in the name of another helper');
select matches(tests.says('mentor', 'counsellor', 'x'), '^refused', 'nor into the conversation of another helper');
select matches(tests.says('devotee', 'counsellor', 'x', 'counsellor'), '^refused: new row violates', 'the owner cannot invent words of the counsellor');
select matches(tests.says('mentor', 'mentor', words), '^refused', 'a comment is refused when it has ' || what) from (values
  ('   ', 'only spaces'), (E'\n\n', 'only line breaks'), (U&'\200B\00A0', 'only invisible signs'), ('a' || repeat(' ', 1000), 'more than 1000 signs with the spaces'), ('a' || repeat(' ', 1000000) || 'b', 'a million spaces')) v (words, what);
select is(tests.does('mentor', format('insert into public.comments (owner_id, card_date, helper_id, author_id, body) values (%L, %L, %L, %L, %L)', tests.id('devotee'), tests.day(1), tests.id('mentor'), tests.id('mentor'), E'Hare Krishna\n\nVery good')), '1', 'a comment can have several lines');
select is(tests.does('mentor', 'delete from public.comments where body like ''Hare%'''), '1', 'and its writer can take it away');
select matches(tests.says('mentor', 'mentor', repeat('a', 1001)), '^refused', 'a comment of 1001 letters is refused');
select matches(tests.does('mentor', format('insert into public.comments (owner_id, card_date, helper_id, author_id, body, created_at) values (%L, %L, %L, %L, %L, %L)', tests.id('devotee'), tests.day(), tests.id('mentor'), tests.id('mentor'), 'x', '2020-01-01')), '^refused: permission denied', 'nobody can choose the time of a comment');

select is(tests.reads('devotee'), '(c1) (m1) (m2)', 'the owner reads all');
select is(tests.reads('mentor'), '(m1) (m2)', 'the mentor reads only the own conversation, with the replies');
select is(tests.reads('counsellor'), '(c1)', 'the counsellor too');
select is(tests.reads('other mentor') || tests.reads('stranger'), '', 'nobody else reads anything');
select matches(tests.does('mentor', $$update public.comments set body = 'changed'$$), '^refused: permission denied', 'a comment cannot be changed');

-- New comments and read marks.
select is(tests.sees('devotee', 'select count(*) from public.new_comments()'), '(2)', 'two comments are new for the owner');
select is(tests.sees('mentor', 'select count(*) from public.new_comments()'), '(1)', 'the reply is new for the mentor');
select is(tests.marks('devotee', 'm1'), '1', 'the owner marks one as read');
select is(tests.sees('devotee', 'select count(*) from public.new_comments()'), '(1)', 'one is left');
select is(tests.sees('mentor', 'select * from public.comment_reads'), '', 'the writer does not learn that it was read');
select matches(tests.marks('mentor', 'c1'), '^refused: new row violates', 'a comment that one cannot read cannot be marked');
select matches(tests.does('mentor', format('insert into public.comment_reads (comment_id, reader_id) values (%L, %L)', (select id from public.comments where body = 'm1'), tests.id('devotee'))), '^refused', 'nobody can mark for another person');
select matches(tests.does('devotee', 'delete from public.comment_reads'), '^refused: permission denied', 'a mark stays');

-- Deleting, and the end of a link.
select is(tests.does('mentor', $$delete from public.comments where body in ('c1', 'm2')$$), '0', 'a mentor cannot delete what others wrote');
select is(tests.does('stranger', 'delete from public.comments'), '0', 'a stranger cannot delete anything');
select is(tests.does('devotee', $$delete from public.comments where body = 'c1'$$), '1', 'the owner can delete any comment on the own card');
select is(tests.says('mentor', 'mentor', 'm3'), '1', 'the mentor writes once more');
select is(tests.does('mentor', $$delete from public.comments where body = 'm3'$$), '1', 'and can delete it');
select is(tests.does('mentor', $$delete from public.comments where body = 'm1'$$), '1', 'when the mentor deletes the first words, the reply stays');
select matches(tests.says('devotee', 'mentor', 'x'), '^refused: new row violates', 'but the owner cannot go on alone');
select is(tests.says('mentor', 'mentor', 'm1'), '1', 'the mentor writes again');
select is(tests.sees('devotee', format('select public.end_link(%L)', (select id from public.mentor_links where kind = 'mentor'))), '()', 'the devotee ends the link');
select is(tests.reads('mentor'), '', 'the mentor reads nothing any more, not even the own words');
select is(tests.sees('mentor', 'select count(*) from public.new_comments()'), '(0)', 'and gets nothing new');
select is(tests.does('mentor', 'delete from public.comments'), '0', 'cannot delete them');
select matches(tests.says('mentor', 'mentor', 'x'), '^refused: new row violates', 'and cannot write');
select matches(tests.says('devotee', 'mentor', 'x'), '^refused: new row violates', 'the owner cannot reply after the end');
select is(tests.reads('devotee'), '(m1) (m2)', 'the owner still has the conversation');

select * from finish();
rollback;
