import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, askIn } from '../game-engine/analyze.js';

// All lines here are made up for the tests.
const promises = (text, pendingAsk = null) => analyze(text, { pendingAsk }).promises;

test('a promise to investigate is found', () => {
  for (const line of [
    'We will investigate Biden.',
    "We'll look into the Bidens for you.",
    'No problem, we will investigate Biden.',
    'I promise to open an investigation.',
    'If you send the aid, we will investigate Biden.',
    'We won’t lie to you, and we will investigate Biden.',
    'I will announce an investigation of Biden tomorrow, Mr. President!',
    "Don't worry, we can investigate Burisma",
  ]) {
    assert.ok(promises(line).includes('investigation'), line);
  }
});

test('a refusal, a question or plain talk is not a promise', () => {
  for (const line of [
    'We will not investigate Biden.',
    'We won’t investigate Biden.',
    'I cannot promise an investigation of Biden.',
    'I will never, ever investigate Biden.',
    'Will you ask us to investigate Biden?',
    'You keep asking me to investigate Biden.',
    'We will discuss investigating Biden another day.',
    'An investigation of Biden would be inappropriate.',
    'We will open an investigation of Russian war crimes.',
    'We are fighting corruption, and we will continue.',
    'We will look into the budget.',
  ]) {
    assert.deepEqual(promises(line), [], line);
  }
});

test('a short yes counts only when he has just asked', () => {
  assert.deepEqual(promises('Yes, Mr. President.', 'investigation'), ['investigation']);
  assert.deepEqual(promises('Okay, deal.', 'media'), ['media']);
  assert.deepEqual(promises("We'll do that favor for you.", 'investigation'), ['investigation']);
  assert.deepEqual(promises('Yes, Mr. President.'), []);
  assert.deepEqual(promises('No, Mr. President.', 'investigation'), []);
  assert.deepEqual(promises('Yes, I understand that you want it, but we cannot.', 'investigation'), []);
});

test('a promise of a TV appearance is found', () => {
  assert.deepEqual(promises('I will do an interview on Fox News.'), ['media']);
  assert.deepEqual(promises('I saw your interview on Fox News.'), []);
  assert.deepEqual(promises('I will not do an interview.'), []);
});

test('words are matched whole', () => {
  for (const line of ['We need it now.', 'I know the north well.', 'Nothing beats a notebook.']) {
    assert.equal(analyze(line).refused, false, line);
  }
  assert.deepEqual(analyze('The greater area is smarting.').praise, []);
});

test('a refusal is about his request, not about the war', () => {
  for (const line of ['No.', 'No, Mr. President.', 'We cannot investigate Biden.', 'That is unacceptable.']) {
    assert.equal(analyze(line).refused, true, line);
  }
  for (const line of ['We cannot hold the line without help.', 'We will not accept Russian occupation.', "I can't wait to work with you."]) {
    assert.equal(analyze(line).refused, false, line);
  }
});

test('an argument needs a sentence', () => {
  assert.deepEqual(analyze('Congress NATO Russia').arguments, []);
  assert.deepEqual(analyze('Congress already approved this money.').arguments, ['congress']);
});

test('an insult to Russia is not an insult to him', () => {
  assert.equal(analyze('Putin is a liar.').insulted, false);
  assert.equal(analyze('You are a liar.').insulted, true);
});

test('odd input does not break it', () => {
  for (const line of ['', '   ', '?!?!', '🙂🙂', '<script>alert(1)</script>', 'a'.repeat(5000), 'но мы не согласны']) {
    assert.deepEqual(analyze(line).promises, []);
  }
});

test('his requests are recognized', () => {
  assert.equal(askIn('One little investigation of Biden.'), 'investigation');
  assert.equal(askIn('Would you say so in a TV interview?'), 'media');
  assert.equal(askIn('Nice weather here.'), null);
});
