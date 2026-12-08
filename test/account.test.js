/**
 * The account changed while the page runs (the live channel's `account`: a theme, a look or a
 * language chosen in Settings on another device): the shell asks who is signed in again and applies
 * them as its start does, once for every window, since the modules in a window leave the page's
 * theme and language to it. It only asked for the modules again: a theme chosen on the phone
 * reached a laptop with Work open only while Next was mounted, until the page was reloaded.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHELL_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'shell');
const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));

test('who is signed in, asked again: the same person’s choices followed; someone else, nobody or no answer changes nothing', async () => {
  const { followAccount } = await import('../shell/starting.js');
  const followed = [];
  const same = (person) => person?.id === 7;
  const follow = async (person) => { followed.push(person.theme); };
  const ana = { id: 7, theme: 'dark' };
  assert.equal(await followAccount({ ask: async () => ({ user: ana }), same, follow }), ana);
  assert.deepEqual(followed, ['dark']);
  assert.equal(await followAccount({ ask: async () => ({ user: { id: 8, theme: 'light' } }), same, follow }), null, 'someone else: the start’s to handle');
  assert.equal(await followAccount({ ask: async () => ({ user: null }), same, follow }), null, 'nobody: the session’s own end handles it');
  assert.equal(await followAccount({ ask: async () => { throw new Error('offline'); }, same, follow }), null, 'no answer: the next notice asks again');
  assert.equal(await followAccount({ ask: async () => null, same, follow }), null);
  assert.deepEqual(followed, ['dark']);
});

test('in work.js: an account notice asks again and applies the theme, the look and the language as the start does', () => {
  const onAccount = work.slice(work.indexOf('hub.onAccount('), work.indexOf('if (started.checked) keepFresh();'));
  assert.match(onAccount, /refreshModules\(\{ look: true \}\);/, 'the look chosen there, painted here');
  assert.match(onAccount, /if \(!checking\) \{\s*followAccount\(\{\s*ask: \(\) => api\.get\('\/api\/auth\/me'\),/,
    'asked again, unless the start’s own question is still out (afterCheck applies them then)');
  assert.match(onAccount, /same: \(person\) => person\?\.id != null && person\.id === user\?\.id,/);
  assert.match(onAccount, /follow: \(person\) => \{ user = person; followTheme\(user\); return followLanguage\(user\); \},/);
  // The rules the start and its check apply, written once.
  assert.match(body('followTheme'), /if \(THEMES\.includes\(person\?\.theme\) && person\.theme !== themeChoice\) theme\.set\(person\.theme\);/);
  assert.match(body('start'), /\n\s*followTheme\(user\);\n\s*\/\/ And their language/);
  assert.match(body('afterCheck'), /user = person;\s*followTheme\(user\);\s*followLanguage\(user\);/);
  // The answer taken (takeModules, which Settings › Modules' own answer goes through too).
  assert.match(body('refreshModules'), /takeModules\(answer, \{ asStart, look \}\);/);
  assert.match(body('takeModules'), /if \(asStart\) keepStart\(user, answer\);\s*if \(look && answer\.look\) applyLook\(answer\.look\);/);
  assert.match(work, /async function refreshModules\(\{ asking = null, asStart = false, look = asStart \} = \{\}\)/, 'the start’s answer paints it, as before');
  // A language set while the page runs draws every window again in place: the page doesn't reload
  // (only the host's own pages in their frames, which read the language as they load).
  const setter = work.slice(work.indexOf('const language = {'), work.indexOf('// The registry, before any module'));
  assert.match(setter, /frame\?\.contentWindow\.location\.reload\(\)/);
  assert.doesNotMatch(setter, /window\.location\.reload\(\)/);
});
