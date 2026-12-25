// Turns the real screens into HTML and reads what a player would see when
// something goes wrong. No browser is involved, so it says nothing about looks.
import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { createApp } from '../../server/app.js';
import GeminiOpponent from '../../server/opponents/gemini.js';
import { chooseOpponent } from '../../server/opponents/index.js';

const realFetch = globalThis.fetch;
const LINE = 'Congress already approved this money.';
let vite;
let App;
let useGameStore;
let servers = [];

before(async () => {
  vite = await createServer({
    root: fileURLToPath(new URL('..', import.meta.url)),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { disabled: true },
  });
  ({ default: App } = await vite.ssrLoadModule('/src/App.jsx'));
  ({ useGameStore } = await vite.ssrLoadModule('/src/stores/gameStore.js'));
});
beforeEach(() => useGameStore.setState(useGameStore.getInitialState(), true));
after(async () => {
  globalThis.fetch = realFetch;
  servers.forEach((server) => { server.closeAllConnections(); server.close(); });
  await vite.close();
});

const store = () => useGameStore.getState();
// Off a browser, the store hands the screens its first state only. So lend that
// one the state of now while the HTML is made.
const page = () => {
  const first = useGameStore.getInitialState();
  const kept = { ...first };
  Object.assign(first, store());
  try {
    return renderToStaticMarkup(createElement(App)).replaceAll('&#x27;', "'");
  } finally {
    Object.assign(first, kept);
  }
};
const button = (words) => new RegExp(`<button[^>]*>${words}</button>`).exec(page())?.[0];

const serve = async (options) => {
  const server = createApp(options).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  servers.push(server);
  const base = `http://localhost:${server.address().port}`;
  globalThis.fetch = (path, request) => realFetch(base + path, request);
};
const gemini = (answer) => ({
  mode: 'ai',
  label: GeminiOpponent.label,
  create: () => new GeminiOpponent({ apiKey: 'not-a-real-key', fetch: answer }),
});

test('when Gemini fails on a line, the page says so, and the opening line is not blamed on it', async (t) => {
  t.mock.method(console, 'error', () => {});
  await serve({ opponent: gemini(async () => new Response('{}', { status: 503 })) });
  await store().startCall();
  assert.ok(page().includes('Scripted line<'));
  assert.ok(!page().includes('Gemini did not answer'));

  assert.equal(await store().say(LINE), true);
  assert.ok(page().includes('Scripted line: Gemini did not answer'));
  assert.ok(page().includes('7 lines left'));
});

test('while he thinks, the page says so and takes no second line', async () => {
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  await serve({
    opponent: gemini(async () => {
      await waiting;
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'A made-up answer.' }] } }] }));
    }),
  });
  await store().startCall();
  const said = store().say(LINE);
  assert.ok(page().includes('He is thinking it over'));
  assert.match(button('Say it'), /disabled/);
  assert.equal(await store().say('Another line.'), false);
  release();
  assert.equal(await said, true);
  assert.ok(!page().includes('He is thinking it over'));
  assert.ok(page().includes('A made-up answer.'));
});

test('after a restart, the page says what happened, and a new call shows that it is connecting', async () => {
  await serve({ opponent: chooseOpponent({}) });
  await store().startCall();
  await serve({ opponent: chooseOpponent({}) }); // a fresh server knows no calls
  assert.equal(await store().say(LINE), false);
  assert.ok(page().includes('the game was restarted'));
  assert.ok(button('Start a new call'));

  const starting = store().startCall();
  assert.match(button('Connecting…'), /disabled/);
  assert.ok(!page().includes('He is thinking it over'));
  await starting;
  assert.ok(button('Say it'));
  assert.ok(page().includes('8 lines left'));
});

test('the satire line and its short copy by the text box are on the page during a call', async () => {
  await serve({ opponent: chooseOpponent({}) });
  await store().startCall();
  assert.ok(page().includes('Nobody said these things.'));
  assert.ok(page().includes('Satire. All of it is made up.'));
});
