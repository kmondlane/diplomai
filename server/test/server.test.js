import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { chooseOpponent } from '../opponents/index.js';
import { games } from './made-up-games.js';

let server;
let base;
before(async () => {
  server = createApp({ opponent: chooseOpponent({}) }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

const post = async (path, body) => {
  const response = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body ?? {}),
  });
  return { status: response.status, data: await response.json() };
};
const start = async () => (await post('/api/session/start')).data;
const say = (id, text) => post(`/api/session/${id}/interact`, { text });

test('a full game over the wire, then another one', async () => {
  const { sessionId, opponent, opening, state } = await start();
  assert.equal(opponent.mode, 'scripted');
  assert.equal(opening.source, 'scripted');
  assert.equal(state.score, 0);

  let last;
  for (const line of games.firmAndPolite) {
    const { status, data } = await say(sessionId, line);
    assert.equal(status, 200);
    assert.ok(data.reply.text.length > 0);
    last = data.state;
    if (last.status === 'over') break;
  }
  assert.equal(last.winner, 'zelensky');
  assert.equal((await say(sessionId, 'Wait.')).status, 409);

  const again = await start();
  assert.notEqual(again.sessionId, sessionId);
  assert.equal(again.state.turn, 0);
});

test('two calls do not mix', async () => {
  const [one, two] = [await start(), await start()];
  await say(one.sessionId, 'We will investigate Biden.');
  const { data } = await say(two.sessionId, 'Congress already approved this money.');
  assert.deepEqual(data.state.concessions, []);
  assert.equal(data.state.turn, 1);
});

test('bad requests get a clear answer and use no turn', async () => {
  const { sessionId } = await start();
  for (const text of ['', '   ', 5, null, { a: 1 }]) {
    const { status, data } = await say(sessionId, text);
    assert.equal(status, 400);
    assert.ok(data.error);
  }
  assert.equal((await say('no-such-call', 'Hello.')).status, 404);
  assert.equal((await say(sessionId, 'Hello.')).data.state.turn, 1);
});

test('an ended call is gone', async () => {
  const { sessionId } = await start();
  assert.equal((await post(`/api/session/${sessionId}/end`)).status, 200);
  assert.equal((await say(sessionId, 'Hello.')).status, 404);
});

test('no address hands out a key', async () => {
  const response = await fetch(`${base}/api/config/gemini-key`);
  assert.equal(response.status, 404);
});
