// dev/stand-in-server.mjs
// A stand-in for Supabase on this computer, to try the sign-in in a development build: npm run stand-in.
// The database part is real: it runs the project's own migrations. Only Google's page and the sessions are played.
// Several phones can use it at the same time, each as another person, to try what happens between people.
// The app reaches it through its normal setting EXPO_PUBLIC_SUPABASE_URL. A release build refuses any address without https, so it can never be used there.
import { createServer } from 'node:http';

import { createStandIn } from './stand-in-api.mjs';

const PORT = 54390;
const PEOPLE = { Ananda: '11111111-1111-4111-8111-111111111111', Govinda: '22222222-2222-4222-8222-222222222222', Radha: '33333333-3333-4333-8333-333333333333', Keshava: '44444444-4444-4444-8444-444444444444', Madhavi: '55555555-5555-4555-8555-555555555555' };

const { auth, handle } = await createStandIn({ people: Object.values(PEOPLE), sessionLength: Number(process.env.SESSION_SECONDS ?? 3600) });

const accountPage = (query) => `<!doctype html><meta name="viewport" content="width=device-width"><title>Stand-in for Google</title>
<body style="font: 20px sans-serif; padding: 24px"><h1>Stand-in for Google</h1>
${Object.keys(PEOPLE).map((who) => `<p><a href="/agree?${new URLSearchParams([...query, ['who', who]])}">Continue as ${who}</a></p>`).join('')}
<p><a href="${query.get('redirect_to')}?error=access_denied">Say no</a></p>`;

createServer(async (request, response) => {
  const { pathname: path, searchParams: query } = new URL(request.url, 'http://stand-in');
  const send = (status, body, headers = { 'content-type': 'application/json' }) => {
    console.log(request.method, path, status);
    // A text from the database goes out in quotes, as JSON. Only the page is sent as it is.
    const isPage = headers['content-type'] === 'text/html';
    response.writeHead(status, headers).end(isPage || body === undefined ? body : JSON.stringify(body));
  };
  let text = '';
  for await (const part of request) text += part;
  try {
    if (path === '/auth/v1/authorize') return send(200, accountPage(query), { 'content-type': 'text/html' });
    if (path === '/agree') return send(302, undefined, { location: auth.agree(query, PEOPLE[query.get('who')]) });
    const body = text ? JSON.parse(text) : {};
    const token = request.headers.authorization?.replace('Bearer ', '') ?? null;
    const answer = await handle({ method: request.method, path, query, body, token });
    return send(answer.status, answer.body, { 'content-type': 'application/json', ...(answer.range && { 'content-range': answer.range }) });
  } catch (error) {
    send(400, { message: error.message });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Stand-in for Supabase on http://127.0.0.1:${PORT}`));
