#!/usr/bin/env node
// Fails when a file that git tracks looks like it holds a key, or when a .env
// file is tracked. It never prints the text that matched.
//
//   node scripts/check-keys.mjs            every tracked file
//   node scripts/check-keys.mjs --staged   what the next commit would hold
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const RULES = [
  { name: 'Google API key', pattern: /AIza[0-9A-Za-z_-]{35}/ },
  { name: 'Google API key', pattern: /\bAQ\.[0-9A-Za-z_-]{30,}/ },
  { name: 'secret key', pattern: /\bsk[-_][0-9A-Za-z_-]{20,}/ },
  { name: 'GitHub token', pattern: /\b(?:gh[pousr]_[0-9A-Za-z]{36,}|github_pat_[0-9A-Za-z_]{22,})/ },
  { name: 'AWS access key', pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: 'private key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  // HeyGen keys have no fixed start: they are long base64 text ending in "=".
  { name: 'long key', pattern: /["'`=\s][0-9A-Za-z+/]{40,}={1,2}(?=["'`\s<>,;)&]|$)/ },
  {
    name: 'key written into the code',
    pattern: /(?:api[-_]?key|secret|token|password)["']?\s*[:=]\s*["'`](?!mock|example|your)(?=[^"'`\s]*[0-9])[0-9A-Za-z+/=_.-]{24,}["'`]/i,
  },
  // Without quotes, as in settings files: SOME_API_KEY=value
  {
    name: 'key in a setting',
    pattern: /^\s*(?:export |set |\$env:)?["']?[A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*\s*=\s*(?!mock|example|your)(?=\S*[0-9])[0-9A-Za-z+/=_-]{20,}["']?\s*$/,
  },
];

// Checksums in lockfiles look like long keys and are not secret.
const isLockfile = (path) => /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/.test(path);
const isInstalled = (path) => /(^|\/)node_modules\//.test(path);
const isEnvFile = (path) => /(^|\/)([^/]*\.env|\.env(\.[^/]*|rc)?)$/i.test(path) && !/\.env\.example$/.test(path);

export function findKeys(path, text) {
  if (isEnvFile(path)) return [{ path, line: 1, name: 'settings file that must not be committed' }];
  if (isInstalled(path)) return [];
  const rules = isLockfile(path) ? RULES.filter((rule) => rule.name !== 'long key') : RULES;
  const found = [];
  // Windows PowerShell writes UTF-16, which puts an empty byte beside each letter.
  text.replaceAll('\0', '').split('\n').forEach((content, index) => {
    const rule = rules.find(({ pattern }) => pattern.test(content));
    if (rule) found.push({ path, line: index + 1, name: rule.name });
  });
  return found;
}

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

function main() {
  // First, because git lists only the folder it runs in.
  process.chdir(git('rev-parse', '--show-toplevel').trim());
  const staged = process.argv.includes('--staged');
  const listed = staged
    ? git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z')
    : git('ls-files', '-z');

  // Read what git holds, not the working copy, so the answer is about the commit.
  const found = listed
    .split('\0')
    .filter((path) => path && !isInstalled(path))
    .flatMap((path) => findKeys(path, isEnvFile(path) ? '' : git('show', `:${path}`)));

  if (found.length === 0) {
    console.log('No keys found.');
    return;
  }
  for (const { path, line, name } of found) console.error(`${path}:${line}: looks like a ${name}`);
  console.error('\nMove it to .env, which git ignores. If it was ever pushed, replace the key as well.');
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
