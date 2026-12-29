// dev/test-two-at-once.mjs
// Lets two people, or two phones of one person, do something at the same moment, many times, and looks at the result after each round.
// GitHub runs it on its throwaway Supabase with psql, a connection for each side. At the end it takes the locks away and must see mistakes, or it would prove nothing.
// npm run test:db runs it with --in-turn: the small Postgres there has one connection, so the two sides act one after the other. That only shows that the test itself is right.
import { execFile } from 'node:child_process';

const IN_TURN = process.argv.includes('--in-turn');
const ROUNDS = IN_TURN ? 12 : 100;
const ROUNDS_WITHOUT_LOCKS = 25;
// The database that "supabase db start" makes. The address and the password are the same on every computer, and nothing else can be tested with this file.
const DATABASE = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

const id = (number) => `aaaaaaaa-0000-4000-8000-00000000000${number}`;
const [DEVOTEE, HELPER, OTHER_HELPER] = [id(1), id(2), id(3)];
const LINKS = [id(8), id(9)];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const day = (ago) => `private.sadhana_day('Asia/Kolkata') - ${ago}`;
const text = (value) => `'${value}'`;

// The helper can also be the one who asked. Then the devotee answers.
const link = (number, devotee, helper, kind, askedBy) => ({
  make: `insert into public.mentor_links (id, devotee_id, helper_id, kind, requested_by) values ('${LINKS[number]}', '${devotee}', '${helper}', '${kind}', '${askedBy}');`,
  accept: { who: askedBy === devotee ? helper : devotee, call: `public.answer_link('${LINKS[number]}', true)` },
});
const roles = (devotee, helper, other) =>
  [devotee, helper, other].map((role, index) => `update public.profiles set role = '${role}' where id = '${id(index + 1)}';`).join(' ');

// make: what is there before. acts: what the two sides do at once. succeed: how many of them must work. refusals: the only answers the other may get.
// look: one text about what is there afterwards, which has to be "right".
const STORIES = {
  'two counsellors become active for one devotee': () => {
    const links = [HELPER, OTHER_HELPER].map((helper, number) => link(number, DEVOTEE, helper, 'counsellor', pick([DEVOTEE, helper])));
    return {
      make: `${roles('devotee', 'counsellor', 'counsellor')} ${links.map(({ make }) => make).join(' ')}`,
      acts: links.map(({ accept }) => accept),
      succeed: 1,
      refusals: ['link_not_pending', 'counsellor_place_taken'],
      look: `select case when count(*) = 1 then 'right' else count(*) || ' active counsellors' end from public.mentor_links where devotee_id = '${DEVOTEE}' and kind = 'counsellor' and status = 'active'`,
    };
  },
  'a request is accepted while the helper changes the role': () => {
    const [kind, before, after] = pick([['mentor', 'mentor', 'devotee'], ['mentor', 'counsellor', 'devotee'], ['counsellor', 'counsellor', 'mentor'], ['counsellor', 'counsellor', 'devotee']]);
    const { make, accept } = link(0, DEVOTEE, HELPER, kind, DEVOTEE);
    return {
      make: `${roles('devotee', before, 'devotee')} ${make}`,
      acts: [accept, { who: HELPER, call: `public.change_role('${after}')` }],
      succeed: 1,
      refusals: ['helper_role_not_allowed', 'end_links_first'],
      look: `select coalesce(min('an active ' || l.kind || ' link of a ' || p.role), 'right') from public.mentor_links l join public.profiles p on p.id = l.helper_id where l.status = 'active' and not private.can_help(p.role, l.kind)`,
    };
  },
  'a new goal and a new card are saved': () => {
    const [goalDay, cardDay] = pick([[0, 0], [1, 0], [2, 1], [0, 1]]);
    return {
      make: `insert into public.mala_goals (owner_id, starts_on, goal) values ('${DEVOTEE}', ${day(9)}, 16);`,
      acts: [
        { who: DEVOTEE, call: `public.set_mala_goal('${DEVOTEE}', 4::smallint, ${day(goalDay)})` },
        { who: DEVOTEE, call: `public.save_card('${DEVOTEE}', ${day(cardDay)}, now(), '{"rounds": 5}')` },
      ],
      succeed: 2,
      refusals: [],
      look: `select coalesce(min(case when c.mala_goal = ${goalDay >= cardDay ? 4 : 16} then 'right' else 'a card with the goal ' || c.mala_goal end), 'no card') from public.daily_cards c where c.owner_id = '${DEVOTEE}'`,
    };
  },
  // Each side needs both people, the other way round. Without a fixed order they would wait for each other for ever.
  'two people accept each other as mentor': () => {
    const links = [link(0, DEVOTEE, HELPER, 'mentor', DEVOTEE), link(1, HELPER, DEVOTEE, 'mentor', HELPER)];
    return {
      make: `${roles('mentor', 'mentor', 'devotee')} ${links.map(({ make }) => make).join(' ')}`,
      acts: links.map(({ accept }) => accept),
      succeed: 2,
      refusals: [],
      look: `select case when count(*) = 2 then 'right' else count(*) || ' active links' end from public.mentor_links where status = 'active'`,
    };
  },
};

const EMPTY = `delete from public.mentor_links; delete from public.daily_cards where owner_id = '${DEVOTEE}'; delete from public.mala_goals where owner_id = '${DEVOTEE}';`;
const NOBODY = `delete from auth.users where id in (${[1, 2, 3].map((number) => text(id(number))).join(', ')});`;
const PEOPLE = `${NOBODY} ${[1, 2, 3].map((number) => `insert into auth.users (id) values ('${id(number)}'); insert into public.profiles (id, display_name) values ('${id(number)}', 'Person ${number}');`).join(' ')}`;

const WITHOUT_LOCKS = `do $$
declare f oid; n int := 0;
begin
  for f in select oid from pg_proc where pronamespace = 'private'::regnamespace and proname in ('take_turn', 'change_role', 'answer_link') loop
    if pg_get_functiondef(f) !~ ' for (no key )?update;' then raise exception 'no lock found in %', f::regprocedure; end if;
    execute regexp_replace(pg_get_functiondef(f), ' for (no key )?update;', ';', 'g');
    n := n + 1;
  end loop;
  if n <> 3 then raise exception 'only % functions found', n; end if;
end $$`;

// Each call has its own connection. Gives back the last line of the answer, or the database's own words when it refuses.
const withPsql = (sql) =>
  new Promise((resolve) => {
    execFile('psql', [DATABASE, '-XqAt', '-v', 'ON_ERROR_STOP=1', '-c', sql], { timeout: 20_000 }, (error, out, problems) => {
      if (!error) return resolve({ answer: out.trim().split('\n').at(-1) });
      resolve({ refusal: /^ERROR: +(.*)$/m.exec(problems)?.[1] ?? (problems.trim() || error.message) });
    });
  });

async function oneConnection() {
  const { openDatabase } = await import('./database.mjs');
  const db = await openDatabase();
  let last = Promise.resolve();
  const run = async (sql) => {
    try {
      return { answer: String(Object.values((await db.exec(sql)).at(-1)?.rows[0] ?? {})[0] ?? '') };
    } catch (error) {
      await db.exec('rollback');
      return { refusal: error.message };
    }
  };
  return (sql) => (last = last.then(() => run(sql)));
}

const ask = IN_TURN ? await oneConnection() : withPsql;

async function must(sql) {
  const { answer, refusal } = await ask(sql);
  if (refusal) throw new Error(refusal);
  return answer;
}

// One request of the app. It waits a moment, and keeps its locks a moment longer than needed, so the two sides meet in every possible place.
const act = ({ who, call }) =>
  ask(`begin; set local statement_timeout = '10s'; select set_config('request.jwt.claims', '{"sub": "${who}", "role": "authenticated"}', true); set local role authenticated;
    select pg_sleep(${Math.random() * 0.02}); select ${call}; select pg_sleep(${Math.random() * 0.03}); commit`);

// Null when the round ended as it should. Otherwise what was wrong.
async function play({ make, acts, succeed, refusals, look }) {
  await must(`${EMPTY} ${make}`);
  const answers = await Promise.all((IN_TURN && pick([true, false]) ? [...acts].reverse() : acts).map(act));
  const said = answers.flatMap(({ refusal }) => (refusal === undefined ? [] : [refusal]));
  const found = await must(look);
  const isRight = found === 'right' && acts.length - said.length === succeed && said.every((refusal) => refusals.includes(refusal));
  return { problem: isRight ? null : `${found}; ${said.length === 0 ? 'both worked' : `refused: ${said.join(', ')}`}`, said };
}

async function repeat(story, rounds) {
  const problems = [];
  const refusals = {};
  for (let round = 1; round <= rounds; round++) {
    const { problem, said } = await play(story());
    if (problem) problems.push(`round ${round}: ${problem}`);
    for (const refusal of said) refusals[refusal] = (refusals[refusal] ?? 0) + 1;
  }
  return { problems, refusals: Object.entries(refusals).map(([refusal, count]) => `${refusal} ${count}`).join(', ') || 'none' };
}

const started = Date.now();
let failed = false;
await must(PEOPLE);
console.log(IN_TURN ? 'One after the other, only to try the test itself:' : 'At the same moment:');
for (const [name, story] of Object.entries(STORIES)) {
  const { problems, refusals } = await repeat(story, ROUNDS);
  failed ||= problems.length > 0;
  console.log(`${problems.length === 0 ? 'ok    ' : 'FAILED'} ${name}: ${ROUNDS - problems.length} of ${ROUNDS} rounds right. Refusals: ${refusals}`);
  problems.slice(0, 5).forEach((problem) => console.log(`         ${problem}`));
}
if (!IN_TURN) {
  console.log('The same without the locks, which has to go wrong:');
  await must(WITHOUT_LOCKS);
  // The last story is about the order of the locks. Without any lock there is nothing to see in it.
  for (const [name, story] of Object.entries(STORIES).slice(0, 3)) {
    const { problems } = await repeat(story, ROUNDS_WITHOUT_LOCKS);
    failed ||= problems.length === 0;
    console.log(`${problems.length > 0 ? 'ok    ' : 'FAILED'} ${name}: ${problems.length} of ${ROUNDS_WITHOUT_LOCKS} rounds wrong${problems.length > 0 ? `, for example ${problems[0]}` : '. This test would not notice a missing lock.'}`);
  }
}
await must(NOBODY);
console.log(`${Math.round((Date.now() - started) / 1000)} seconds`);
process.exit(failed ? 1 : 0);
