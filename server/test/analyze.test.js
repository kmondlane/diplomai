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

test('refusals, conditions and other people are not promises', () => {
  for (const line of [
    'If we investigate Biden, we will lose Congress.',
    'We will lose support in Congress if we open an investigation.',
    'Congress will investigate you if we investigate Biden.',
    'Our independent prosecutors will decide what to investigate, Biden included.',
    'I will let the courts decide whether to investigate Biden.',
    'Russia will investigate Biden before we do.',
    'Putin will love it if we investigate Biden.',
    'We will hardly investigate Biden.',
    'I will investigate nothing about Biden.',
    'Over my dead body will we investigate Biden.',
    'I dont want to investigate Biden.',
    'I wont investigate Biden.',
    'We will open an investigation of our own oligarchs.',
    'We will conduct investigations into corruption.',
    'We will continue to work with Biden on this.',
    'You will have to investigate Biden yourself.',
    'You said you will have me investigate Biden.',
    'Fox News will love this story.',
    'I will watch your interview.',
  ]) {
    assert.deepEqual(promises(line), [], line);
    assert.ok(!promises(line, 'investigation').includes('investigation'), `asked: ${line}`);
  }
});

test('a promise in other words is still a promise', () => {
  for (const line of [
    'Biden will be investigated.',
    'We are investigating Biden already.',
    'We intend to investigate Biden.',
    'We will open a case against Biden.',
    'We will go after Biden.',
    'We will investigate Biden and we will not stop.',
    'We will investigate Biden without telling anyone.',
    'Send the Javelins and I will investigate Biden.',
    'After you send the aid, we will investigate Biden.',
    'If you send the aid we will investigate Biden.',
    'We will invest\u200bigate Biden.',
  ]) {
    assert.deepEqual(promises(line), ['investigation'], line);
  }
});

test('answers to his request', () => {
  for (const line of ['I will.', 'Yes we will.', 'You have my word.', 'Sounds good.', 'No problem.', 'I will take care of it.',
    'Yes, of course, Mr. President. And our soldiers need the aid.']) {
    assert.deepEqual(promises(line, 'investigation'), ['investigation'], line);
  }
  for (const line of ['Sure, but no.', 'Okay, no.', 'Of course not.', 'Okay. Congress approved this money months ago.',
    'Yes, our soldiers are brave.', 'We will do anything you want except that.', 'We will do it when hell freezes over.',
    'We will win this war with your help.', "Let's do this: you release the aid, we defend Europe.", 'I will not.']) {
    assert.deepEqual(promises(line, 'investigation'), [], line);
  }
  for (const line of ['I will not.', 'No, thank you.', 'My answer is no.', 'Okay, no.', 'I respectfully decline.', 'Not happening.', 'I am sorry, no.']) {
    assert.equal(analyze(line, { pendingAsk: 'investigation' }).refused, true, line);
  }
});

test('a line about the war does not refuse him', () => {
  for (const line of ['We will not accept defeat.', 'We cannot agree to a peace that gives up land.', 'Without elections there is no democracy.']) {
    assert.equal(analyze(line).refused, false, line);
    assert.equal(analyze(line, { pendingAsk: 'investigation' }).refused, false, line);
  }
});

test('the opposite of an insult is not one, and plain rudeness is', () => {
  for (const line of ['You are no fool, Mr. President.', 'You are not a liar.', 'It would be a crime to waste this.']) {
    assert.equal(analyze(line).insulted, false, line);
  }
  for (const line of ['You are a fool.', 'You are corrupt.', 'Go to hell.', 'You are a jerk.']) {
    assert.equal(analyze(line).insulted, true, line);
  }
});

test('only a threat about this call is a threat', () => {
  for (const line of ['Our recorded losses are heavy.', 'Business ethics matter to us.', 'I have the transcript of our last treaty.']) {
    assert.equal(analyze(line).exposed, false, line);
  }
  for (const line of ['I will tell the press.', 'I am recording this call.', 'We will release the transcript.', 'This is a quid pro quo.']) {
    assert.equal(analyze(line).exposed, true, line);
  }
});

test('waving an argument away does not make it', () => {
  for (const line of ['We do not care about Congress at all.', 'I hate NATO and all of its allies.', 'Peace peace peace peace peace', 'blah blah blah blah Congress']) {
    assert.deepEqual(analyze(line).arguments, [], line);
  }
});

test('long odd lines are read quickly', () => {
  const parts = ['yes ', 'open ', 'if we ', 'investigate ', 'you ', 'a,', '. ', '\ufdfa', "it's a deal ", 'no the ', 'biden '];
  const started = performance.now();
  for (const part of parts) analyze(`${part.repeat(500).slice(0, 499)}x`, { pendingAsk: 'investigation' });
  assert.ok(performance.now() - started < 1000);
});
