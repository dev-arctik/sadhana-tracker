// dev/stand-in-server.mjs
// A stand-in for Supabase on this computer, to try the sign-in in a development build: npm run stand-in.
// The database part is real: it runs the project's own migrations. Only Google's page and the sessions are played.
// The app reaches it through its normal setting EXPO_PUBLIC_SUPABASE_URL. A release build refuses any address without https, so it can never be used there.
import { createServer } from 'node:http';

import { openDatabase } from './database.mjs';
import { createStandInAuth } from './stand-in-auth.ts';

const PORT = 54390;
const PEOPLE = { Ananda: '11111111-1111-4111-8111-111111111111', Govinda: '22222222-2222-4222-8222-222222222222', Radha: '33333333-3333-4333-8333-333333333333' };

const db = await openDatabase();
const auth = createStandInAuth(Date.now, Number(process.env.SESSION_SECONDS ?? 3600));
for (const id of Object.values(PEOPLE)) await db.query('insert into auth.users (id) values ($1)', [id]);

const name = (text) => {
  if (!/^[a-z_]+$/.test(text)) throw new Error(`"${text}" is not a name.`);
  return `"${text}"`;
};

// Every request runs with the rights of the person who asks, like on the real server.
const as = (user, work) =>
  db.transaction(async (run) => {
    await run.query("select set_config('request.jwt.claims', $1, true)", [user ? JSON.stringify({ sub: user, role: 'authenticated' }) : '']);
    await run.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return work(run);
  });

function data(path, query, body, user) {
  const [, , , place, rpc] = path.split('/');
  if (place === 'rpc') {
    const keys = Object.keys(body);
    const values = keys.map((key) => (body[key] !== null && typeof body[key] === 'object' ? JSON.stringify(body[key]) : body[key]));
    return as(user, (run) => run.query(`select public.${name(rpc)}(${keys.map((key, index) => `${name(key)} => $${index + 1}`).join(', ')}) as value`, values)).then(({ rows }) => rows[0].value || null);
  }
  // The database writes the JSON itself, so dates look the same as from the real server.
  const columns = query.get('select').split(',').map((column) => name(column.trim())).join(', ');
  const filters = [...query].filter(([, value]) => value.startsWith('eq.'));
  const where = filters.map(([column], index) => `${name(column)}::text = $${index + 1}`).join(' and ') || 'true';
  const order = query.get('order') ? `order by ${name(query.get('order').split('.')[0])}` : '';
  return as(user, (run) => run.query(`select coalesce(json_agg(found), '[]') as value from (select ${columns} from public.${name(place)} where ${where} ${order}) found`, filters.map(([, value]) => value.slice(3)))).then(({ rows }) => rows[0].value);
}

const accountPage = (query) => `<!doctype html><meta name="viewport" content="width=device-width"><title>Stand-in for Google</title>
<body style="font: 20px sans-serif; padding: 24px"><h1>Stand-in for Google</h1>
${Object.keys(PEOPLE).map((who) => `<p><a href="/agree?${new URLSearchParams([...query, ['who', who]])}">Continue as ${who}</a></p>`).join('')}
<p><a href="${query.get('redirect_to')}?error=access_denied">Say no</a></p>`;

createServer(async (request, response) => {
  const { pathname: path, searchParams: query } = new URL(request.url, 'http://stand-in');
  const send = (status, body, headers = { 'content-type': 'application/json' }) => {
    console.log(request.method, path, status);
    response.writeHead(status, headers).end(typeof body === 'string' ? body : body === undefined || body === null ? undefined : JSON.stringify(body));
  };
  let text = '';
  for await (const part of request) text += part;
  try {
    if (path === '/auth/v1/authorize') return send(200, accountPage(query), { 'content-type': 'text/html' });
    if (path === '/agree') return send(302, undefined, { location: auth.agree(query, PEOPLE[query.get('who')]) });
    const body = text ? JSON.parse(text) : {};
    const token = request.headers.authorization?.replace('Bearer ', '') ?? null;
    const answer = auth.handle({ method: request.method, path, query, body, token });
    if (answer) return send(answer.status, answer.body);
    return send(200, (await data(path, query, body, auth.whoIs(token))) ?? undefined);
  } catch (error) {
    send(error.code === '23505' ? 409 : 400, { code: error.code, message: error.message });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Stand-in for Supabase on http://127.0.0.1:${PORT}`));
