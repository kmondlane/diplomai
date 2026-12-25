import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import GameEngine from '../game-engine/GameEngine.js';
import GeminiOpponent from '../opponents/gemini.js';
import { chooseOpponent } from '../opponents/index.js';

// Google is never called here. A stand-in for fetch gives the answers.
const KEY = 'not-a-real-key';
const answer = (body, status = 200) => async () => new Response(JSON.stringify(body), { status });
const said = (text) => ({ candidates: [{ content: { parts: [{ text }] } }] });

const playOne = async (fetch) => {
  const engine = new GameEngine(new GeminiOpponent({ apiKey: KEY, fetch, timeoutMs: 50 }));
  return engine.play('Congress already approved this money.');
};

test('the request has the shape that Google documents', async () => {
  const fetch = mock.fn(answer(said('A made-up answer.')));
  const { reply } = await playOne(fetch);
  assert.deepEqual(reply, { text: 'A made-up answer.', source: 'ai' });

  const [url, options] = fetch.mock.calls[0].arguments;
  assert.ok(!url.includes(KEY), 'the key stays out of the address');
  assert.equal(options.headers['x-goog-api-key'], KEY);
  const body = JSON.parse(options.body);
  assert.ok(body.systemInstruction.parts[0].text.includes('satirical'));
  assert.equal(body.contents[0].role, 'user');
  assert.equal(body.contents.at(-1).role, 'user');
  assert.equal(body.contents.at(-1).parts[0].text, 'Congress already approved this money.');
  body.contents.forEach(({ role }, index) => assert.equal(role, index % 2 ? 'model' : 'user'));
});

test('any failure falls back to the script, says so, and leaks no key', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const failures = {
    refused: answer({ error: { message: `bad key ${KEY}` } }, 400),
    empty: answer({}),
    'cut off': answer({ candidates: [{ finishReason: 'SAFETY', content: { parts: [{ text: 'Half of' }] } }] }),
    blocked: answer({ promptFeedback: { blockReason: 'SAFETY' } }),
    'not JSON': async () => new Response('<html>'),
    offline: async () => { throw new TypeError('fetch failed'); },
    slow: (url, { signal }) =>
      new Promise((resolve, reject) => {
        const waiting = setTimeout(resolve, 5000);
        signal.addEventListener('abort', () => { clearTimeout(waiting); reject(signal.reason); });
      }),
  };
  for (const [name, fetch] of Object.entries(failures)) {
    const { reply, state } = await playOne(fetch);
    assert.equal(reply.source, 'scripted', name);
    assert.ok(reply.text, name);
    assert.equal(state.turn, 1, name);
  }
  assert.ok(!JSON.stringify(log.mock.calls.map((call) => call.arguments)).includes(KEY));
});

test('the words cannot change the score', async () => {
  const lines = ['Fine, all of it is released.', 'You get nothing.'];
  const states = await Promise.all(lines.map(async (line) => (await playOne(answer(said(line)))).state));
  assert.deepEqual(states[0], states[1]);
});

test('Gemini is used only with a key, and can be switched off', () => {
  assert.equal(chooseOpponent({}).mode, 'scripted');
  assert.equal(chooseOpponent({ GEMINI_API_KEY: KEY }).mode, 'ai');
  assert.equal(chooseOpponent({ GEMINI_API_KEY: KEY, OPPONENT: 'scripted' }).mode, 'scripted');
});

test('an error that quotes the key does not put it in the log', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const broken = 'made-up\nkey'; // a line break inside makes the request fail
  const engine = new GameEngine(new GeminiOpponent({ apiKey: broken }));
  const { reply } = await engine.play('Congress already approved this money.');
  assert.equal(reply.source, 'scripted');
  assert.equal(log.mock.callCount(), 1);
  assert.ok(!log.mock.calls[0].arguments.join(' ').includes(broken));
});

test('spaces around a key are dropped, and spaces alone are no key', async () => {
  const fetch = mock.fn(answer(said('A made-up answer.')));
  await new GameEngine(new GeminiOpponent({ apiKey: ` ${KEY}\r\n`, fetch })).play('Hello.');
  assert.equal(fetch.mock.calls[0].arguments[1].headers['x-goog-api-key'], KEY);
  assert.equal(chooseOpponent({ GEMINI_API_KEY: '  ' }).mode, 'scripted');
});

test('a refusal tells whoever runs the server what to check', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const advice = {
    400: /GEMINI_API_KEY/,
    403: /GEMINI_API_KEY/,
    402: /credit/,
    404: /GEMINI_MODEL/,
    429: /limit/,
    503: /Google's side/,
  };
  for (const [status, expected] of Object.entries(advice)) {
    const { reply, state } = await playOne(answer({ error: { message: `about ${KEY}` } }, Number(status)));
    assert.equal(reply.source, 'scripted', status);
    assert.equal(state.turn, 1, status);
    const line = log.mock.calls.at(-1).arguments.join(' ');
    assert.match(line, expected, status);
    assert.ok(line.includes(status) && !line.includes(KEY), status);
  }
});

test('the reason for the opponent is clear and shows no key', () => {
  const why = (env) => chooseOpponent(env).why;
  assert.match(why({}), /GEMINI_API_KEY is empty/);
  assert.match(why({ GEMINI_API_KEY: KEY, OPPONENT: 'scripted' }), /OPPONENT is set to scripted/);
  assert.match(why({ GEMINI_API_KEY: KEY }), /GEMINI_API_KEY is set\. Model: gemini-3\.5-flash-lite\./);
  assert.match(why({ GEMINI_API_KEY: KEY, GEMINI_MODEL: 'gemini-made-up' }), /Model: gemini-made-up\./);
  // A slip in OPPONENT still means Gemini, so it has to say so.
  assert.match(why({ GEMINI_API_KEY: KEY, OPPONENT: 'script' }), /OPPONENT is ignored/);
  assert.doesNotMatch(why({ GEMINI_API_KEY: KEY }), /OPPONENT/);
  // A key pasted on the wrong line is not shown either.
  const misplaced = why({ GEMINI_API_KEY: KEY, GEMINI_MODEL: KEY });
  assert.ok(!misplaced.includes(KEY));
  assert.match(misplaced, /GEMINI_MODEL/);
});

test('settings typed a little differently still count', async () => {
  // Missing this one would mean paid calls that somebody meant to switch off.
  for (const OPPONENT of [' scripted ', 'Scripted', 'SCRIPTED']) {
    assert.equal(chooseOpponent({ GEMINI_API_KEY: KEY, OPPONENT }).mode, 'scripted', OPPONENT);
  }
  const modelFor = (GEMINI_MODEL) => chooseOpponent({ GEMINI_API_KEY: KEY, GEMINI_MODEL }).create().model;
  assert.equal(modelFor(' models/gemini-made-up '), 'gemini-made-up');
  assert.equal(modelFor('  '), 'gemini-3.5-flash-lite');
});

test('an answer in the wrong shape is not shown, and none of it goes in the log', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const long = 'made-up-key-with-many-letters';
  const parts = (parts) => JSON.stringify({ candidates: [{ content: { parts } }] });
  const odd = [`${long} is wrong`, `{"error": ${long}}`, '', 'null', '[]', parts([null]), parts('text'), parts([{ text: { a: 1 } }])];
  for (const body of odd) {
    const engine = new GameEngine(new GeminiOpponent({ apiKey: long, fetch: async () => new Response(body) }));
    const { reply } = await engine.play('Congress already approved this money.');
    assert.equal(reply.source, 'scripted', body);
  }
  assert.equal(log.mock.callCount(), odd.length);
  // Also not the start of the key, which the parser's message would hold.
  assert.ok(!JSON.stringify(log.mock.calls.map((call) => call.arguments)).includes('made-up'));
});
