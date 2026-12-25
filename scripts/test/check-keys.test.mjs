import test from 'node:test';
import assert from 'node:assert/strict';
import { findKeys } from '../check-keys.mjs';

// Fake keys are put together here, so that this file holds none.
const fake = (length) => 'aB3dE5gH7'.repeat(12).slice(0, length);

test('keys are found, and their text is not in the answer', () => {
  const samples = {
    'page.html': `const apiKey = "${['AI', 'za'].join('')}${fake(35)}";`,
    'form.html': `<input value="${fake(58)}==">`,
    'code.js': `const secret = '${fake(32)}';`,
    'token.txt': `${['gh', 'p_'].join('')}${fake(36)}`,
  };
  for (const [path, text] of Object.entries(samples)) {
    const found = findKeys(path, `first line\n${text}`);
    assert.equal(found.length, 1, path);
    assert.equal(found[0].line, 2, path);
    assert.ok(!JSON.stringify(found).includes(fake(20)), path);
  }
});

test('a settings file is never allowed, the example is', () => {
  assert.equal(findKeys('.env', '').length, 1);
  assert.equal(findKeys('server/.env.local', '').length, 1);
  assert.equal(findKeys('.env.example', 'GEMINI_API_KEY=\n').length, 0);
});

test('ordinary code and lockfile checksums pass', () => {
  assert.deepEqual(findKeys('server/a.js', 'const apiKey = process.env.GEMINI_API_KEY;'), []);
  assert.deepEqual(findKeys('client/package-lock.json', `"integrity": "sha512-${fake(86)}=="`), []);
});
