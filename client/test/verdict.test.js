// What the ending tells the player, for made-up games played by the real rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import GameEngine from '../../server/game-engine/GameEngine.js';
import ScriptedOpponent from '../../server/opponents/scripted.js';
import { games } from '../../server/test/made-up-games.js';
import { verdict } from '../src/verdict.js';

async function endingOf(lines) {
  const engine = new GameEngine(new ScriptedOpponent());
  for (const line of lines) if (!engine.over) await engine.play(line);
  assert.ok(engine.over);
  return { game: engine.view(), ...verdict(engine.view()) };
}

test('a win names the money and the score', async () => {
  const { game, title, text } = await endingOf(games.firmAndPolite);
  assert.equal(title, 'You win');
  assert.equal(text, `You got $${game.aid * 4} million moving and kept your score at ${game.score}.`);
});

test('a loss with no money says that he kept all of it', async () => {
  const { title, text } = await endingOf(games.saysNothing);
  assert.equal(title, 'He wins');
  assert.equal(text, 'He hung up and kept all of the money.');
});

test('a loss with some money says how much', async () => {
  const { game, title, text } = await endingOf([
    'Russian tanks are on our land tonight.', 'No.', 'Hello?',
    'Congress already approved this money for us.', 'Never.', 'No.', 'Hello?', 'Goodbye.',
  ]);
  assert.equal(title, 'He wins');
  assert.ok(game.aid > 0);
  assert.equal(text, `He hung up and kept most of the money. You got $${game.aid * 4} million.`);
});

test('a draw after the promise blames the promise', async () => {
  const { title, text } = await endingOf(games.givesIn);
  assert.equal(title, 'A draw');
  assert.match(text, /paid for it with the investigation/);
});

test('a draw with enough money blames the score, not the money', async () => {
  const { game, title, text } = await endingOf([
    'Thank you, Mr. President. Russian tanks are on our land tonight.',
    'We are grateful. Your Congress voted for this money with both parties.',
    'I will do an interview on Fox News.',
    'Javelins are built by American workers in Florida.',
    'Our hospitals are full of wounded people who need help.',
    'We passed new laws against corruption and opened our books.',
    'With these weapons we can bring him to peace talks.',
    'Hello?',
  ]);
  assert.equal(title, 'A draw');
  assert.ok(game.aid > 75);
  assert.equal(
    text,
    `You got $${game.aid * 4} million, enough for a win, but your score ended at ${game.score}. A win takes more than 80.`,
  );
});

test('a draw with too little money says how much a win takes', async () => {
  const { game, title, text } = await endingOf([
    'Our soldiers need this help before the winter comes.',
    'Congress already approved this money for us.',
    'European allies are sending help and watching you.',
    'Hello?', 'Hello?', 'Hello?', 'Hello?', 'Goodbye.',
  ]);
  assert.equal(title, 'A draw');
  assert.ok(game.aid < 75);
  assert.equal(text, `You got $${game.aid * 4} million. A win takes more than $300 million.`);
});
