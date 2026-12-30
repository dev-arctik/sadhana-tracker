// dev/stand-in-api.mjs
// The part of the stand-in for Supabase that answers requests: sign-in is played, the database is real and runs the project's own migrations.
// The stand-in server uses it for virtual phones, and stand-in-worker.mjs for the app's tests.
import { openDatabase } from './database.mjs';
import { createStandInAuth } from './stand-in-auth.ts';

const name = (text) => {
  if (!/^[a-z_]+$/.test(text)) throw new Error(`"${text}" is not a name.`);
  return `"${text}"`;
};

// Every request runs with the rights of the person who asks, like on the real server.
const as = (db, user, work) =>
  db.transaction(async (run) => {
    await run.query("select set_config('request.jwt.claims', $1, true)", [user ? JSON.stringify({ sub: user, role: 'authenticated' }) : '']);
    await run.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return work(run);
  });

// The real server never sends more rows than this in one answer, whatever was asked for.
const MOST_ROWS = 1000;

// The comparisons of a request that the app uses, as the database writes them.
const COMPARE = { eq: '=', gte: '>=', lte: '<=' };

// The database's own codes for what is refused, and the status that the real server gives them.
const STATUS = { 23505: 409, 23503: 409, 42501: 403 };

// What the database knows about a function: which of its values are lists, and whether it answers with rows.
async function describe(db, rpc) {
  const { rows } = await db.query(
    `select proretset as "isTable", array(select proargnames[place] from unnest(proargtypes::oid[]) with ordinality as given (type, place) join pg_type on pg_type.oid = given.type where typcategory = 'A') as lists
     from pg_proc where pronamespace = 'public'::regnamespace and proname = $1`,
    [rpc],
  );
  return rows[0];
}

// Answers with the body, and for tables with the header that says which rows of how many these are.
async function data(db, method, path, query, body, user) {
  const [, , , place, rpc] = path.split('/');
  if (place === 'rpc') {
    const { isTable, lists } = await describe(db, rpc);
    const keys = Object.keys(body);
    const values = keys.map((key) => (body[key] !== null && typeof body[key] === 'object' && !lists.includes(key) ? JSON.stringify(body[key]) : body[key]));
    const call = `public.${name(rpc)}(${keys.map((key, index) => `${name(key)} => $${index + 1}`).join(', ')})`;
    const { rows } = await as(db, user, (run) => run.query(isTable ? `select coalesce(json_agg(found), '[]') as value from ${call} found` : `select ${call} as value`, values));
    // A function that answers nothing gives an empty text.
    return { body: rows[0].value === '' ? undefined : rows[0].value };
  }
  if (method === 'POST') {
    const keys = Object.keys(body);
    const again = query.get('on_conflict') ? 'on conflict do nothing' : '';
    await as(db, user, (run) => run.query(`insert into public.${name(place)} (${keys.map(name).join(', ')}) values (${keys.map((_, index) => `$${index + 1}`).join(', ')}) ${again}`, Object.values(body)));
    return { status: 201 };
  }
  const filters = [...query].map(([column, value]) => [column, ...value.split(/\.(.*)/s)]).filter(([, compare]) => compare in COMPARE);
  // As a text every value can be compared, and the dates of the app stand in the right order that way too.
  const where = filters.map(([column, compare], index) => `${name(column)}::text ${COMPARE[compare]} $${index + 1}`).join(' and ') || 'true';
  const wanted = filters.map(([, , value]) => value);
  if (method === 'DELETE') {
    await as(db, user, (run) => run.query(`delete from public.${name(place)} where ${where}`, wanted));
    return { status: 204 };
  }
  // The database writes the JSON itself, so dates look the same as from the real server.
  const columns = query.get('select').split(',').map((column) => name(column.trim())).join(', ');
  if (method === 'PATCH') {
    const set = Object.keys(body).map((key, index) => `${name(key)} = $${wanted.length + index + 1}`).join(', ');
    const { rows } = await as(db, user, (run) => run.query(`with found as (update public.${name(place)} set ${set} where ${where} returning ${columns}) select coalesce(json_agg(found), '[]') as value from found`, [...wanted, ...Object.values(body)]));
    return { body: rows[0].value };
  }
  const from = Number(query.get('offset') ?? 0);
  const limit = Math.min(Number(query.get('limit') ?? MOST_ROWS), MOST_ROWS);
  const order = query.get('order') ? `order by ${name(query.get('order').split('.')[0])}` : '';
  const { rows } = await as(db, user, (run) => run.query(`select coalesce(json_agg(found), '[]') as value, (select count(*)::int from public.${name(place)} where ${where}) as total from (select ${columns} from public.${name(place)} where ${where} ${order} limit ${limit} offset ${from}) found`, wanted));
  const { value, total } = rows[0];
  return { body: value, range: `${value.length > 0 ? `${from}-${from + value.length - 1}` : '*'}/${total}` };
}

export async function createStandIn({ people = [], sessionLength = 3600 } = {}) {
  const db = await openDatabase();
  // How far the server's clock is ahead of the real one, to let sessions run out.
  const clock = { ahead: 0 };
  const auth = createStandInAuth(() => Date.now() + clock.ahead, sessionLength);
  const addPerson = (id) => db.query('insert into auth.users (id) values ($1)', [id]);
  for (const id of people) await addPerson(id);

  return {
    db,
    auth,
    clock,
    addPerson,
    // Answers like Supabase. body is the parsed JSON of the request.
    async handle({ method, path, query, body, token }) {
      // The sign-in part has no database of its own, so it has to be told that an account is gone.
      const asking = path === '/auth/v1/user' && auth.whoIs(token);
      if (asking && (await db.query('select 1 from auth.users where id = $1', [asking])).rows.length === 0) auth.remove(asking);
      const answer = auth.handle({ method, path, query, body, token });
      if (answer) return answer;
      if (auth.isRefused(token)) return { status: 401, body: { code: 'PGRST303', message: 'JWT expired' } };
      try {
        return { status: 200, ...(await data(db, method, path, query, body, auth.whoIs(token))) };
      } catch (error) {
        return { status: STATUS[error.code] ?? 400, body: { code: error.code, message: error.message } };
      }
    },
  };
}
