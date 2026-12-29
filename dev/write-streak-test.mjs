// dev/write-streak-test.mjs
// Makes supabase/tests/070_streak.sql from shared/streak-cases.json, so the server's streak is always tested with the same cases as the app's.
// The result is not kept in git. npm run test:db and the GitHub job make it anew each time.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const { cases } = JSON.parse(readFileSync(join(root, 'shared/streak-cases.json'), 'utf8'));

writeFileSync(
  join(root, 'supabase/tests/070_streak.sql'),
  `-- supabase/tests/070_streak.sql
-- Made by dev/write-streak-test.mjs from shared/streak-cases.json. Change the cases there.
begin;
select plan(${cases.length});
select tests.make_people();

create function tests.streak(cards jsonb, today date) returns integer language plpgsql as $$
begin
  delete from public.daily_cards;
  insert into public.daily_cards (owner_id, card_date, mala_goal, rounds, edited_at)
    select tests.id('devotee'), c.card_date, c.mala_goal, c.rounds, now() from jsonb_to_recordset(cards) as c (card_date date, mala_goal smallint, rounds smallint);
  -- A card of another person must never count.
  insert into public.daily_cards (owner_id, card_date, mala_goal, rounds, edited_at) select tests.id('stranger'), today - n, 1, 1, now() from generate_series(0, 3) n;
  return private.mala_streak(tests.id('devotee'), today);
end $$;

select is(tests.streak(c -> 'cards', (c ->> 'today')::date), (c ->> 'streak')::integer, c ->> 'name')
from jsonb_array_elements($cases$${JSON.stringify(cases)}$cases$) c;

select * from finish();
rollback;
`,
);
