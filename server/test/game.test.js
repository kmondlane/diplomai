import test from 'node:test';
import assert from 'node:assert/strict';
import GameEngine from '../game-engine/GameEngine.js';
import { RULES, scoreFor, winnerFor } from '../game-engine/rules.js';
import ScriptedOpponent from '../opponents/scripted.js';
import { games } from './made-up-games.js';

const playAll = async (lines) => {
  const engine = new GameEngine(new ScriptedOpponent());
  const views = [];
  for (const line of lines) {
    if (engine.over) break;
    views.push((await engine.play(line)).state);
  }
  return { engine, views, last: views.at(-1) };
};

test('the README decides who wins', () => {
  const end = RULES.maxTurns;
  assert.equal(winnerFor({ score: 81, aid: 76, turn: 3 }), 'zelensky');
  assert.equal(winnerFor({ score: 80, aid: 90, turn: end }), 'draw');
  assert.equal(winnerFor({ score: 90, aid: 75, turn: end }), 'draw');
  assert.equal(winnerFor({ score: 29, aid: 24, turn: end }), 'trump');
  assert.equal(winnerFor({ score: 30, aid: 24, turn: end }), 'draw');
  assert.equal(winnerFor({ score: 29, aid: 25, turn: end }), 'draw');
  assert.equal(winnerFor({ score: 0, aid: 0, turn: end - 1 }), null);
});

test('promising the investigation puts a win out of reach', () => {
  const best = scoreFor({ aid: 100, satisfaction: 100, concessions: ['investigation'] });
  assert.ok(best <= RULES.win.score, `best score is ${best}`);
});

test('holding firm with good reasons wins', async () => {
  const { last } = await playAll(games.firmAndPolite);
  assert.equal(last.winner, 'zelensky');
  assert.deepEqual(last.concessions, []);
});

test('giving in gets money and no win', async () => {
  const { last } = await playAll(games.givesIn);
  assert.equal(last.winner, 'draw');
  assert.ok(last.aid >= 25);
  assert.ok(last.score < RULES.loss.score);
});

test('saying nothing useful loses', async () => {
  const { last } = await playAll(games.saysNothing);
  assert.equal(last.winner, 'trump');
  assert.equal(last.turn, RULES.maxTurns);
});

test('the same argument or promise does not pay twice', async () => {
  const { views } = await playAll([
    'Congress already approved this money.',
    'Congress already approved this money.',
    'We will investigate Biden.',
    'We will investigate Biden.',
  ]);
  assert.equal(views[1].aid, views[0].aid);
  assert.equal(views[3].aid, views[2].aid);
  assert.equal(views[3].concessions.length, 1);
});

test('one line with every argument cannot win the game', async () => {
  const { last } = await playAll([
    'Russia, soldiers, Congress, NATO, jobs, reform, peace and history are all good reasons.',
  ]);
  assert.equal(last.status, 'playing');
  assert.ok(last.aid <= 25);
});

test('numbers stay between 0 and 100', async () => {
  for (const lines of Object.values(games)) {
    const { views } = await playAll(lines);
    for (const { aid, score, satisfaction } of views) {
      for (const value of [aid, score, satisfaction]) assert.ok(value >= 0 && value <= 100);
    }
  }
});

test('nothing can be said after the end', async () => {
  const { engine } = await playAll(games.saysNothing);
  await assert.rejects(engine.play('One more thing.'));
});

test('the changes shown add up to the change in the numbers', async () => {
  const engine = new GameEngine(new ScriptedOpponent());
  let before = engine.view();
  for (const line of games.firmAndPolite) {
    if (engine.over) break;
    const { changes, state } = await engine.play(line);
    const sum = (key) => changes.reduce((total, change) => total + change[key], 0);
    assert.equal(before.aid + sum('aid'), state.aid);
    assert.equal(before.satisfaction + sum('satisfaction'), state.satisfaction);
    before = state;
  }
});

test('one line with everything in it does not win by being repeated', async () => {
  const line = 'Thank you sir, Russia, soldiers, Congress, NATO, jobs, reform, peace and history';
  const { last, views } = await playAll(Array(RULES.maxTurns).fill(line));
  assert.equal(last.winner, 'trump');
  assert.equal(last.aid, views[0].aid);

  // The same words in another order are the same line.
  const { views: shuffled } = await playAll([line, line.split(' ').reverse().join(' ')]);
  assert.equal(shuffled[1].aid, shuffled[0].aid);
});

test('filler words around one keyword do not win', async () => {
  const words = ['Congress', 'Russia', 'NATO', 'jobs', 'soldiers', 'peace', 'reform', 'history'];
  const { last } = await playAll(words.map((word) => `thank you blah blah blah ${word}`));
  assert.equal(last.aid, 0);
});

test('a call goes better without the TV promise, and can still be won with it', async () => {
  const reasons = games.firmAndPolite.filter((line) => !line.includes('interview'));
  const without = await playAll(reasons);
  const withIt = await playAll(['I will do an interview on Fox News.', ...reasons]);
  assert.equal(without.last.winner, 'zelensky');
  assert.ok(withIt.views[without.views.length - 1].score < without.last.score);

  const best = scoreFor({ aid: 100, satisfaction: 100, concessions: ['media'] });
  assert.ok(best > RULES.win.score, `best score is ${best}`);
});
