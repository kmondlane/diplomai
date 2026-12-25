import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { LIMITS } from '../limits.js';
import { chooseOpponent } from '../opponents/index.js';
import { games } from './made-up-games.js';

let server;
let base;
before(async () => {
  const limits = { ...LIMITS, linesPerMinute: 1000, startsPerMinute: 1000 };
  server = createApp({ opponent: chooseOpponent({}), limits }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

const send = async (to, path, body) => {
  const response = await fetch(to + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body ?? {}),
  });
  return { status: response.status, data: await response.json() };
};
const post = (path, body) => send(base, path, body);
// Runs a server of its own, for tests that need other settings.
const withServer = async (options, run) => {
  const own = createApp({ opponent: chooseOpponent({}), ...options }).listen(0);
  await new Promise((resolve) => own.once('listening', resolve));
  try {
    await run((path, body) => send(`http://localhost:${own.address().port}`, path, body));
  } finally {
    own.close();
  }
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

test('a line that comes in again gets the same answer and uses no turn', async () => {
  const { sessionId } = await start();
  const line = { text: 'Congress already approved this money.', turn: 0 };
  const first = await post(`/api/session/${sessionId}/interact`, line);
  const again = await post(`/api/session/${sessionId}/interact`, line);
  assert.deepEqual(again.data, first.data);
  assert.equal(again.data.state.turn, 1);

  await post(`/api/session/${sessionId}/interact`, { text: 'Hello.', turn: 1 });
  const stale = await post(`/api/session/${sessionId}/interact`, { text: 'Something else.', turn: 0 });
  assert.equal(stale.status, 409);
  assert.equal(stale.data.restart, true);
});

test('a changed line after a lost answer brings that answer, and the game goes on', async () => {
  const { sessionId } = await start();
  const path = `/api/session/${sessionId}/interact`;
  const first = await post(path, { text: 'Congress already approved this money.', turn: 0 });
  const changed = await post(path, { text: 'Our soldiers need this aid now.', turn: 0 });
  assert.equal(changed.status, 409);
  assert.ok(!changed.data.restart);
  assert.deepEqual(changed.data.missed, { text: 'Congress already approved this money.', ...first.data });
  assert.equal((await post(path, { text: 'Our soldiers need this aid now.', turn: 1 })).data.state.turn, 2);
});

test('a line sent while he is answering is turned away', async () => {
  let answer;
  const slow = {
    mode: 'scripted',
    label: 'Slow stand-in',
    create: () => ({
      opening: () => ({ text: 'Hello.', source: 'scripted' }),
      reply: () => new Promise((resolve) => { answer = resolve; }),
    }),
  };
  await withServer({ opponent: slow }, async (call) => {
    const { sessionId } = (await call('/api/session/start')).data;
    const first = call(`/api/session/${sessionId}/interact`, { text: 'One.', turn: 0 });
    while (!answer) await new Promise((resolve) => setTimeout(resolve, 5));
    // The same line again, after the connection broke, waits for the same answer.
    const same = call(`/api/session/${sessionId}/interact`, { text: 'One.', turn: 0 });
    const second = await call(`/api/session/${sessionId}/interact`, { text: 'Two.', turn: 0 });
    assert.equal(second.status, 409);
    assert.ok(!second.data.restart);
    answer({ text: 'Fine.', source: 'scripted' });
    assert.equal((await first).data.state.turn, 1);
    assert.deepEqual((await same).data, (await first).data);
  });
});

test('long and broken messages get a clear answer', async () => {
  const { sessionId, maxLineLength } = await start();
  assert.equal((await say(sessionId, 'a'.repeat(maxLineLength))).status, 200);
  assert.equal((await say(sessionId, 'a'.repeat(maxLineLength + 1))).status, 400);
  assert.equal((await say(sessionId, 'a'.repeat(20_000))).status, 413);
  const broken = await post(`/api/session/${sessionId}/interact`, '{"text": ');
  assert.equal(broken.status, 400);
  assert.ok(!/SyntaxError|node_modules/.test(broken.data.error));
});

test('limits on lines, starts and open calls', async () => {
  const limits = { lineLength: 500, linesPerMinute: 2, startsPerMinute: 3, openCalls: 2 };
  await withServer({ limits }, async (call) => {
    const { sessionId } = (await call('/api/session/start')).data;
    const line = `/api/session/${sessionId}/interact`;
    assert.equal((await call(line, { text: 'One.' })).status, 200);
    assert.equal((await call(line, { text: 'Two.' })).status, 200);
    assert.equal((await call(line, { text: 'Three.' })).status, 429);
    assert.equal((await call('/api/session/start')).status, 201);
    assert.equal((await call('/api/session/start')).status, 503);
    assert.equal((await call('/api/session/start')).status, 429);
  });
});

test('no address hands out a key', async () => {
  const response = await fetch(`${base}/api/config/gemini-key`);
  assert.equal(response.status, 404);
});

test('a quiet call is forgotten, also when nobody starts another', async () => {
  await withServer({ idleMs: 50 }, async (call) => {
    const { sessionId } = (await call('/api/session/start')).data;
    await new Promise((resolve) => setTimeout(resolve, 150));
    const { status, data } = await call(`/api/session/${sessionId}/interact`, { text: 'Hello.' });
    assert.equal(status, 404);
    assert.equal(data.restart, true);
    assert.match(data.error, /quiet for too long, or the game was restarted/);
  });
});

test('one visitor cannot take every line', async () => {
  await withServer({ limits: { openCalls: 3, openCallsPerVisitor: 2 } }, async (call) => {
    const ids = [];
    for (let count = 0; count < 5; count += 1) {
      const { status, data } = await call('/api/session/start');
      assert.equal(status, 201);
      ids.push(data.sessionId);
    }
    const answers = await Promise.all(ids.map((id) => call(`/api/session/${id}/interact`, { text: 'Hello.' })));
    assert.deepEqual(answers.map(({ status }) => status), [404, 404, 404, 200, 200]);
  });
});

test('another site cannot start a call or read an answer', async () => {
  const response = await fetch(`${base}/api/session/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain', Origin: 'https://another-site.example' },
    body: '{}',
  });
  assert.equal(response.status, 415);
  const json = await fetch(`${base}/api/session/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://another-site.example' },
    body: '{}',
  });
  assert.equal(json.headers.get('access-control-allow-origin'), null);
  assert.match(json.headers.get('content-security-policy'), /frame-ancestors 'none'/);
});

test('a request that cannot be read is not called our mistake', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const headers = { 'Content-Type': 'application/json' };
  const bad = [
    fetch(`${base}/api/session/%E0%A4%A/interact`, { method: 'POST', headers, body: '{}' }),
    fetch(`${base}/%E0%A4%A`),
    fetch(`${base}/api/session/start`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=nope' }, body: '{}' }),
  ];
  for (const response of await Promise.all(bad)) {
    assert.ok(response.status >= 400 && response.status < 500, `status ${response.status}`);
    assert.ok(!/node_modules|URIError/.test(await response.text()));
  }
  assert.equal(log.mock.callCount(), 0);
});

test('a line in another alphabet is sent back and uses no turn', async () => {
  const { sessionId } = await start();
  const { status, data } = await say(sessionId, 'Наші солдати гинуть без цієї допомоги.');
  assert.equal(status, 400);
  assert.match(data.error, /English/);
  assert.equal((await say(sessionId, 'Слава Україні! Our soldiers need this aid now.')).data.state.turn, 1);
});
