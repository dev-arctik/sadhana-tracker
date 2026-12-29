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

function data(db, path, query, body, user) {
  const [, , , place, rpc] = path.split('/');
  if (place === 'rpc') {
    const keys = Object.keys(body);
    const values = keys.map((key) => (body[key] !== null && typeof body[key] === 'object' ? JSON.stringify(body[key]) : body[key]));
    return as(db, user, (run) => run.query(`select public.${name(rpc)}(${keys.map((key, index) => `${name(key)} => $${index + 1}`).join(', ')}) as value`, values)).then(({ rows }) => rows[0].value || null);
  }
  // The database writes the JSON itself, so dates look the same as from the real server.
  const columns = query.get('select').split(',').map((column) => name(column.trim())).join(', ');
  const filters = [...query].filter(([, value]) => value.startsWith('eq.'));
  const where = filters.map(([column], index) => `${name(column)}::text = $${index + 1}`).join(' and ') || 'true';
  const order = query.get('order') ? `order by ${name(query.get('order').split('.')[0])}` : '';
  return as(db, user, (run) => run.query(`select coalesce(json_agg(found), '[]') as value from (select ${columns} from public.${name(place)} where ${where} ${order}) found`, filters.map(([, value]) => value.slice(3)))).then(({ rows }) => rows[0].value);
}

export async function createStandIn({ people = [], sessionLength = 3600 } = {}) {
  const db = await openDatabase();
  const auth = createStandInAuth(Date.now, sessionLength);
  const addPerson = (id) => db.query('insert into auth.users (id) values ($1)', [id]);
  for (const id of people) await addPerson(id);

  return {
    db,
    auth,
    addPerson,
    // Answers like Supabase. body is the parsed JSON of the request.
    async handle({ method, path, query, body, token }) {
      const answer = auth.handle({ method, path, query, body, token });
      if (answer) return answer;
      try {
        return { status: 200, body: (await data(db, path, query, body, auth.whoIs(token))) ?? undefined };
      } catch (error) {
        return { status: error.code === '23505' ? 409 : 400, body: { code: error.code, message: error.message } };
      }
    },
  };
}
