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
    const env = { ...process.env, PORT: '0', GEMINI_API_KEY: '', GEMINI_MODEL: '', OPPONENT: '', ...settings };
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
