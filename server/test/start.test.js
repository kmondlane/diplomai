// Starts the real server as its own program and reads what it prints.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const INDEX = fileURLToPath(new URL('../index.js', import.meta.url));
const KEY = 'not-a-real-key';

// Settings given here win over a .env file, also when they are empty.
const firstLines = (settings) =>
  new Promise((resolve, reject) => {
    const env = { ...process.env, PORT: '0', TRUST_PROXY: '', GEMINI_API_KEY: '', GEMINI_MODEL: '', OPPONENT: '', ...settings };
    const server = spawn(process.execPath, [INDEX], { env });
    let printed = '';
    const read = (chunk) => {
      printed += chunk;
      if (/Opponent: .*\n/.test(printed)) server.kill();
    };
    server.stdout.on('data', read);
    server.stderr.on('data', read);
    server.on('error', reject);
    server.on('close', () => resolve(printed));
  });

test('the server says at the start which opponent is on and why', { timeout: 20_000 }, async () => {
  const [none, key, off] = await Promise.all([
    firstLines({}),
    firstLines({ GEMINI_API_KEY: KEY }),
    firstLines({ GEMINI_API_KEY: KEY, OPPONENT: 'scripted' }),
  ]);
  assert.match(none, /^Opponent: Scripted stand-in, because GEMINI_API_KEY is empty\.$/m);
  assert.match(key, /^Opponent: AI-written by Gemini, because GEMINI_API_KEY is set\./m);
  assert.match(off, /^Opponent: Scripted stand-in, because OPPONENT is set to scripted\.$/m);
  for (const printed of [none, key, off]) assert.ok(!printed.includes(KEY));
});

test('a port or proxy count that is no number stops the server, and is not shown', { timeout: 20_000 }, async () => {
  const wrong = [{ PORT: '99999' }, { PORT: '-1' }, { PORT: KEY }, { TRUST_PROXY: 'true' }, { TRUST_PROXY: '1.5' }, { TRUST_PROXY: KEY }];
  const printed = await Promise.all(wrong.map(firstLines));
  wrong.forEach((settings, index) => {
    const [name] = Object.keys(settings);
    assert.match(printed[index], new RegExp(`^${name} must be a whole number from 0 to \\d+\\. The server did not start\\.\\n$`));
  });
  assert.match(await firstLines({ PORT: ' 0 ', TRUST_PROXY: '1' }), /^Opponent: /m);
});
