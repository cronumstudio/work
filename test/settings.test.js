/**
 * The settings an install has: every environment variable the server reads (Work's own code,
 * suite-core's and the open modules') is in .env.example, and the guide names it, unless it is one
 * of the few the guide says are for development and the tests only.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

/** Read by the code, and on purpose not in .env.example: docs/self-hosting.md names each. */
const NOT_FOR_INSTALLS = Object.freeze({
  HOT_RELOAD: 'development: restart when the code changes',
  NOTICE_DELAY_MS: 'the tests: how long grouped notices wait',
  REMINDERS_EVERY_MS: 'the tests: how often reminders are swept',
  STRIPE_API_BASE: 'the tests: a stand-in for Stripe',
  WORKOS_API_URL: 'the tests: a stand-in for WorkOS',
  DIGEST_HOUR: 'Projects on its own: in Work, the host sends the daily summary',
});

/** The .js files of the server: Work's, suite-core's (not its tools or tests) and each open module's. */
function serverFiles() {
  const files = [];
  const walk = (dir, deep) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const at = path.join(dir, entry.name);
      // A module's own copy of suite-core isn't used: Work's is (server/one-suite.mjs).
      if (entry.isDirectory()) { if (deep && entry.name !== 'suite') walk(at, deep); }
      else if (/\.m?js$/.test(entry.name)) files.push(at);
    }
  };
  walk(path.join(ROOT, 'server'), false);
  walk(path.join(ROOT, 'server', 'suite'), false);
  for (const name of ['tasks', 'notes', 'projects', 'next']) walk(path.join(ROOT, 'modules', name, 'server'), true);
  return files;
}

/** Each variable the code reads → the first file that reads it. */
function variablesRead() {
  const found = new Map();
  const patterns = [
    /\benv\??\.([A-Z][A-Z0-9_]+)\b/g, // env.NAME, process.env.NAME, env?.NAME
    /\benv\[['"]([A-Z][A-Z0-9_]+)['"]\]/g, // env['NAME']
  ];
  for (const file of serverFiles()) {
    const source = fs.readFileSync(file, 'utf8');
    const own = [...patterns];
    // About's settings are read by name (about.js `text('…')`, `address('…')`, its LINKS).
    if (path.basename(file) === 'about.js') own.push(/\b(?:text|address)\('([A-Z][A-Z0-9_]+)'\)/g, /\b([A-Z]+_URL): '/g);
    for (const pattern of own) {
      for (const match of source.matchAll(pattern)) if (!found.has(match[1])) found.set(match[1], path.relative(ROOT, file));
    }
  }
  return found;
}

/** The variables .env.example lists, set or commented out (`NAME=` or `# NAME=`). */
const listed = (text) => new Set([...text.matchAll(/^(?:# ?)?([A-Z][A-Z0-9_]+)=/gm)].map((m) => m[1]));

test('every setting the server reads is in .env.example, but those for development and the tests', () => {
  const found = variablesRead();
  assert.ok(found.size > 50, `the code was read (${found.size} variables)`);
  // What changes the install's About, its legal pages and how it runs without Docker among them.
  for (const name of ['SOURCE_URL', 'SOURCE_REVISION', 'TERMS_URL', 'COOKIES_URL', 'TERMS_VERSION', 'SIGNUP_URL', 'MICROSOFT_CLIENT_ID', 'HOST', 'PORT', 'DATA_DIR']) {
    assert.ok(found.has(name), `${name} is read`);
  }
  const example = listed(read('.env.example'));
  const missing = [...found].filter(([name]) => !example.has(name) && !Object.hasOwn(NOT_FOR_INSTALLS, name));
  assert.deepEqual(missing.map(([name, file]) => `${name} (${file})`), [], 'read by the code, not in .env.example');
  for (const name of Object.keys(NOT_FOR_INSTALLS)) {
    assert.ok(found.has(name), `${name} is still read (otherwise take it off this list)`);
    assert.ok(!example.has(name), `${name} is in .env.example: take it off this list`);
  }
});

test('the guide names every setting of .env.example and those left out of it', () => {
  const guide = read('docs/self-hosting.md');
  const example = read('.env.example');
  // The paid service's and the phone apps' are named together, as a block to leave empty.
  const paid = example.indexOf('a paid service and the phone apps');
  assert.ok(paid > 0);
  assert.match(guide, /The rest of `\.env\.example`, under "a paid service and the phone apps"/);
  const named = [...listed(example.slice(0, paid)), ...Object.keys(NOT_FOR_INSTALLS)];
  assert.deepEqual(named.filter((name) => !guide.includes(`\`${name}\``)), [], 'not in docs/self-hosting.md');
});

test('a setting in .env.example or the guide keeps its comment on a line of its own', () => {
  // Docker Compose's env_file takes a comment after an empty value as the value: with
  // `OIDC_CLIENT_SECRET=  # the client's secret`, the token exchange sends that text as the secret.
  const blocks = (text) => [...text.matchAll(/^\s*```[^\n]*\n([\s\S]*?)^\s*```/gm)].map((m) => m[1]).join('\n');
  const trailing = (text) => text.split('\n').filter((line) => /^\s*(?:# ?)?[A-Z][A-Z0-9_]*=\S*\s+#/.test(line)).map((line) => line.trim());
  assert.deepEqual(trailing(read('.env.example')), [], '.env.example');
  assert.deepEqual(trailing(blocks(read('docs/self-hosting.md'))), [], 'docs/self-hosting.md');
});
