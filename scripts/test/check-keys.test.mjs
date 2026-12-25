import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findKeys } from '../check-keys.mjs';

// Fake keys are put together here, so that this file holds none.
const fake = (length) => 'aB3dE5gH7'.repeat(12).slice(0, length);

test('keys are found, and their text is not in the answer', () => {
  const samples = {
    'page.html': `const apiKey = "${['AI', 'za'].join('')}${fake(35)}";`,
    'form.html': `<input value="${fake(58)}==">`,
    'code.js': `const secret = '${fake(32)}';`,
    'settings.txt': `GEMINI_API_KEY=${fake(35)}`,
    'start.bat': `set HEYGEN_API_KEY=${fake(40)}`,
    'attribute.html': `<a data-key=${fake(58)}==>`,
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
  assert.equal(findKeys('prod.env', '').length, 1);
  assert.equal(findKeys('.ENV', '').length, 1);
  assert.equal(findKeys('.env.example', `GEMINI_API_KEY=${fake(39)}`).length, 1);
  assert.equal(findKeys('.env.example', 'GEMINI_API_KEY=\n').length, 0);
});

test('ordinary code and lockfile checksums pass', () => {
  assert.deepEqual(findKeys('server/a.js', 'const apiKey = process.env.GEMINI_API_KEY;'), []);
  assert.deepEqual(findKeys('client/package-lock.json', `"integrity": "sha512-${fake(86)}=="`), []);
});

test('the check covers the whole project from any folder, and UTF-16 files', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'check-keys-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  mkdirSync(join(folder, 'sub'));
  writeFileSync(join(folder, 'sub', 'fine.js'), 'export default 1;');
  const git = (...args) => execFileSync('git', args, { cwd: folder });
  // Git sets these for a hook, and they would point it at the wrong project.
  for (const name of Object.keys(process.env)) if (name.startsWith('GIT_')) delete process.env[name];
  git('init', '-q');
  git('add', '.');
  const script = fileURLToPath(new URL('../check-keys.mjs', import.meta.url));
  const run = () => spawnSync('node', [script], { cwd: join(folder, 'sub'), encoding: 'utf8' });
  assert.equal(run().status, 0, run().stderr);

  const key = `${['AI', 'za'].join('')}${fake(35)}`;
  writeFileSync(join(folder, 'notes.txt'), Buffer.from(`key ${key}`, 'utf16le'));
  git('add', '.');
  const { status, stderr } = run();
  assert.equal(status, 1);
  assert.match(stderr, /notes\.txt:1: looks like a Google API key/);
  assert.ok(!stderr.includes(key));
});
