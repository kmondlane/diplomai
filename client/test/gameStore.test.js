// Plays a full game through the client's own store against a real server.
import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../server/app.js';
import { chooseOpponent } from '../../server/opponents/index.js';
import { games } from '../../server/test/made-up-games.js';
import { useGameStore } from '../src/stores/gameStore.js';

const realFetch = globalThis.fetch;
let server;
let base;
const toServer = (path, options) => realFetch(base + path, options);

before(async () => {
  server = createApp({ opponent: chooseOpponent({}) }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});
after(() => {
  globalThis.fetch = realFetch;
  server.close();
});
beforeEach(() => {
  globalThis.fetch = toServer;
  useGameStore.setState(useGameStore.getInitialState(), true);
});

const store = () => useGameStore.getState();

test('start, talk, reach an ending, play again', async () => {
  assert.equal(store().screen, 'intro');
  await store().startCall();
  assert.equal(store().screen, 'call');
  assert.equal(store().lines.length, 1);

  for (const line of games.firmAndPolite) {
    if (store().screen !== 'call') break;
    assert.equal(await store().say(line), true);
  }
  assert.equal(store().screen, 'ending');
  assert.equal(store().game.winner, 'zelensky');
  assert.ok(store().game.aid > 75);

  await store().startCall();
  assert.equal(store().screen, 'call');
  assert.equal(store().game.score, 0);
  assert.equal(store().lines.length, 1);
});

test('a dead line keeps the game and says what to do', async () => {
  await store().startCall();
  globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
  assert.equal(await store().say('Our soldiers need this aid.'), false);
  assert.equal(store().screen, 'call');
  assert.equal(store().game.turn, 0);
  assert.match(store().error, /line went dead/);

  globalThis.fetch = toServer;
  assert.equal(await store().say('Our soldiers need this aid.'), true);
  assert.equal(store().error, null);
});

test('an answer that got lost is not played twice', async () => {
  await store().startCall();
  globalThis.fetch = async (...request) => {
    await toServer(...request);
    throw new TypeError('fetch failed');
  };
  assert.equal(await store().say('Congress already approved this money.'), false);
  globalThis.fetch = toServer;
  assert.equal(await store().say('Congress already approved this money.'), true);
  assert.equal(store().game.turn, 1);
});

test('a call the server has forgotten offers a new one', async () => {
  await store().startCall();
  await toServer(`/api/session/${store().sessionId}/end`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(await store().say('Hello, are you there?'), false);
  assert.equal(store().lost, true);
});

test('changing the line after a lost answer keeps the game', async () => {
  await store().startCall();
  globalThis.fetch = async (...request) => {
    await toServer(...request);
    throw new TypeError('fetch failed');
  };
  assert.equal(await store().say('Congress already approved this money.'), false);
  globalThis.fetch = toServer;

  // The new line is not sent yet: the answer to the first one arrives instead.
  assert.equal(await store().say('Our soldiers need this aid now.'), false);
  assert.equal(store().lost, false);
  assert.equal(store().game.turn, 1);
  assert.deepEqual(store().lines.map(({ speaker }) => speaker), ['opponent', 'player', 'opponent']);
  assert.equal(store().lines[1].text, 'Congress already approved this money.');

  assert.equal(await store().say('Our soldiers need this aid now.'), true);
  assert.equal(store().game.turn, 2);
  assert.equal(store().error, null);
});

test('an answer that is not from the game is an error in plain words', async () => {
  const notTheGame = async () => new Response('{}', { status: 200 });
  globalThis.fetch = notTheGame;
  await store().startCall();
  assert.equal(store().screen, 'intro');
  assert.match(store().error, /Something went wrong on the line/);

  globalThis.fetch = toServer;
  await store().startCall();
  globalThis.fetch = notTheGame;
  assert.equal(await store().say('Our soldiers need this aid.'), false);
  assert.match(store().error, /Something went wrong on the line/);
  assert.equal(store().game.turn, 0);

  globalThis.fetch = toServer;
  assert.equal(await store().say('Our soldiers need this aid.'), true);
});
