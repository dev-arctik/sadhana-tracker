// dev/stand-in-worker.mjs
// Runs the stand-in beside the app's tests, because the small Postgres cannot start inside Jest. It answers one message for each question.
import { parentPort } from 'node:worker_threads';

import { createStandIn } from './stand-in-api.mjs';

const standIn = await createStandIn();

const ANSWERS = {
  request: ({ query, ...request }) => standIn.handle({ ...request, query: new URLSearchParams(query) }),
  // A new person who is signed in already. Signing in has its own tests.
  person: async ({ id }) => {
    await standIn.addPerson(id);
    return standIn.auth.signIn(id).body;
  },
  // The server's clock goes on, and the phones' clocks do not.
  wait: async ({ hours }) => void (standIn.clock.ahead += hours * 3_600_000),
  sql: async ({ text, values }) => (await standIn.db.query(text, values)).rows,
};

parentPort.on('message', async ({ number, kind, ...question }) => {
  try {
    parentPort.postMessage({ number, answer: await ANSWERS[kind](question) });
  } catch (error) {
    parentPort.postMessage({ number, error: error.message });
  }
});
