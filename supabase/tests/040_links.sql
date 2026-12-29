-- supabase/tests/040_links.sql
-- Mentors and counsellors: who can ask, accept and end, and that access starts with "yes" and stops at once at the end.
begin;
select no_plan();
select tests.make_people();
select tests.fill_card(0);

create function tests.ask(who text, whom text, kind text, i_am_devotee boolean) returns text language sql as $$
  select btrim(tests.sees(who, format('select public.request_link(%L, %L, %L)', tests.id(whom), kind, i_am_devotee)), '()') $$;
create function tests.answer(who text, link text, yes boolean) returns text language sql as $$ select tests.sees(who, format('select public.answer_link(%L, %L)', link, yes)) $$;
create function tests.stop(who text, link text) returns text language sql as $$ select tests.sees(who, format('select public.end_link(%L)', link)) $$;
create function tests.cards(who text) returns text language sql as $$ select tests.sees(who, format('select count(*) from public.daily_cards where owner_id = %L', tests.id('devotee'))) $$;
create function tests.lines(who text) returns text language sql as $$ select tests.sees(who, 'select other_name, kind, status, i_am_devotee, i_asked from public.my_links() order by other_name, status') $$;
create temporary table l (name text primary key, id text);

-- Asking.
select is(tests.ask('devotee', 'stranger', 'mentor', true), 'refused: helper_role_not_allowed', 'a devotee cannot be a mentor');
select is(tests.ask('devotee', 'mentor', 'counsellor', true), 'refused: helper_role_not_allowed', 'a mentor cannot be a counsellor');
select is(tests.ask('stranger', 'devotee', 'mentor', false), 'refused: helper_role_not_allowed', 'a devotee cannot offer to be a mentor');
select matches(tests.ask('mentor', 'mentor', 'mentor', true), '^refused', 'nobody can be their own mentor');
insert into l values ('mentor', tests.ask('devotee', 'mentor', 'mentor', true));
select matches((select id from l where name = 'mentor'), '^[0-9a-f-]{36}$', 'a devotee can ask a mentor');
select matches(tests.ask('devotee', 'mentor', 'mentor', true), '^refused: duplicate key', 'but not twice');
select matches(tests.ask('mentor', 'devotee', 'mentor', false), '^refused: duplicate key', 'and the mentor cannot ask back while it waits');

-- Waiting.
select is(tests.cards('mentor'), '(0)', 'a waiting mentor reads no cards');
select is(tests.sees('mentor', format('select display_name from public.profiles where id = %L', tests.id('devotee'))), '', 'nor the profile');
select is(tests.sees('mentor', format('select public.streak_for(%L)', tests.id('devotee'))), '()', 'nor the streak');
select is(tests.answer('devotee', (select id from l where name = 'mentor'), true), 'refused: link_not_found', 'the one who asked cannot accept');
select is(tests.answer('stranger', (select id from l where name = 'mentor'), true), 'refused: link_not_found', 'a third person cannot accept');
select is(tests.stop('mentor', (select id from l where name = 'mentor')), 'refused: link_not_found', 'the other side declines instead of cancelling');
select is(tests.lines('devotee'), '("Madhava Das",mentor,pending,t,t)', 'the devotee sees the waiting request');
select is(tests.lines('mentor'), '("Damodara Das",mentor,pending,f,f)', 'the mentor sees it too');
select is(tests.lines('stranger'), '', 'nobody else does');

-- Active.
select is(tests.answer('mentor', (select id from l where name = 'mentor'), true), '()', 'the mentor can accept');
select is(tests.answer('mentor', (select id from l where name = 'mentor'), true), 'refused: link_not_pending', 'only once');
select is(tests.cards('mentor'), '(1)', 'now the mentor reads the cards');
select is(tests.stop('stranger', (select id from l where name = 'mentor')), 'refused: link_not_found', 'a third person cannot end the link');
select is(tests.sees('stranger', 'select * from public.mentor_links'), '', 'the link of two others cannot be seen');
select matches(tests.does('stranger', format($$insert into public.mentor_links (devotee_id, helper_id, kind, status, requested_by) values (%1$L, %2$L, 'mentor', 'active', %2$L)$$, tests.id('devotee'), tests.id('stranger'))), '^refused: permission denied', 'nobody can write a link directly');
select matches(tests.does('mentor', $$update public.mentor_links set kind = 'counsellor'$$), '^refused: permission denied', 'nor change one');
select is(tests.sees('mentor', $$select public.change_role('devotee')$$), 'refused: end_links_first', 'a mentor with devotees cannot become a devotee');
select is(tests.sees('stranger', $$select public.change_role('counsellor')$$), '()', 'without links the role can change');

-- One counsellor.
insert into l values ('counsellor', tests.ask('devotee', 'counsellor', 'counsellor', true));
select is(tests.answer('counsellor', (select id from l where name = 'counsellor'), true), '()', 'the counsellor accepts');
select is(tests.ask('stranger', 'devotee', 'counsellor', false), 'refused: counsellor_place_taken', 'another counsellor cannot offer while there is one');
select throws_like(format($$insert into public.mentor_links (devotee_id, helper_id, kind, status, requested_by) values (%1$L, %2$L, 'counsellor', 'active', %1$L)$$, tests.id('devotee'), tests.id('stranger')),
  '%one_active_counsellor%', 'the database itself refuses a second active counsellor');
insert into l values ('new counsellor', tests.ask('devotee', 'stranger', 'counsellor', true));
select is(tests.cards('counsellor'), '(1)', 'while a new one is asked, the present counsellor stays');
select is(tests.answer('stranger', (select id from l where name = 'new counsellor'), true), '()', 'the new counsellor accepts');
select is(tests.cards('counsellor') || tests.cards('stranger') || tests.cards('mentor'), '(0)(1)(1)', 'the old counsellor lost access at once, the new one has it, the mentor is untouched');

-- An offer that waits while the devotee chooses somebody else can never push that person out.
select is(tests.stop('devotee', (select id from l where name = 'new counsellor')), '()', 'the devotee ends the counsellor');
insert into l values ('offer', tests.ask('counsellor', 'devotee', 'counsellor', false));
insert into l values ('wish', tests.ask('devotee', 'stranger', 'counsellor', true));
select is(tests.answer('stranger', (select id from l where name = 'wish'), true), '()', 'the chosen counsellor accepts');
select is(tests.answer('devotee', (select id from l where name = 'offer'), true), 'refused: link_not_pending', 'the waiting offer was cancelled with it');

-- The same if such an offer is still there because two things happened at the same moment.
update public.mentor_links set status = 'pending' where id::text = (select id from l where name = 'offer');
select is(tests.answer('devotee', (select id from l where name = 'offer'), true), 'refused: counsellor_place_taken', 'an offer never replaces the present counsellor');
select is(tests.stop('counsellor', (select id from l where name = 'offer')), '()', 'the one who offered can cancel');

-- Declining, ending, and what remains to be seen.
insert into l values ('declined', tests.ask('devotee', 'other mentor', 'mentor', true));
select is(tests.answer('other mentor', (select id from l where name = 'declined'), false), '()', 'a mentor can decline');
select is(tests.cards('other mentor'), '(0)', 'and reads nothing');
select is(tests.stop('mentor', (select id from l where name = 'mentor')), '()', 'a mentor can leave');
select is(tests.cards('mentor'), '(0)', 'and reads nothing from then on');
select is(tests.sees('mentor', format('select count(*) from public.reading_entries where owner_id = %L', tests.id('devotee'))), '(0)', 'also no entries');
select is(tests.stop('mentor', (select id from l where name = 'mentor')), 'refused: link_not_found', 'an ended link cannot be ended again');
select ok(tests.lines('devotee') like '%("Madhava Das",mentor,ended,t,t)%' and tests.lines('devotee') like '%("Other Das",mentor,declined,t,t)%', 'the devotee sees that the two others closed the link');
select is(tests.lines('mentor') || tests.lines('other mentor'), '', 'the one who closed it gets no line');
update public.mentor_links set closed_at = now() - interval '31 days' where status in ('ended', 'declined');
select ok(tests.lines('devotee') not like '%ended%' and tests.lines('devotee') not like '%declined%', 'after 30 days the lines are gone');
select matches(tests.ask('devotee', 'mentor', 'mentor', true), '^[0-9a-f-]{36}$', 'after the end the two can link again');

select * from finish();
rollback;
