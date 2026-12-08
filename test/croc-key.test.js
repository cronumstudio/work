/**
 * Croc's door on the shell's rail (shell/work.js «Croc's keyhole», places.js `askKeys`): there for
 * whoever has `croc` among their modules, glowing only while a key waits (`GET /croc/api/keys` →
 * `{ waiting: n }`, n above 0), and without that module nothing is asked. The endpoint is
 * Croc's own and written apart: here a stand-in server answers it, and the page's code runs on
 * stand-ins for its rail and its modules.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { askKeys, keyWaiting, KEYS_URL, KEYS_EVERY_MS, CROC } from '../shell/places.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const LANGS = ['en', 'es', 'fr', 'de', 'it'];

/* ------------------------------ the answer, and its asking ------------------------------ */

test('only `{ waiting: n }` with n above 0 says a key waits', () => {
  assert.equal(KEYS_URL, '/croc/api/keys');
  assert.equal(CROC, 'croc');
  assert.equal(KEYS_EVERY_MS, 60 * 1000, 'once a minute');
  for (const [answer, expected] of [
    [{ waiting: 1 }, true], [{ waiting: 7 }, true], [{ waiting: 0 }, false], [{ waiting: -1 }, false],
    [{ waiting: '2' }, false], [{ waiting: null }, false], [{ waiting: NaN }, false], [{ waiting: Infinity }, false],
    [{}, false], [{ keys: 3 }, false], [null, false], [undefined, false], [3, false], ['waiting', false], [[1], false],
  ]) assert.equal(keyWaiting(answer), expected, JSON.stringify(answer));
});

/** A stand-in for Croc's `GET /croc/api/keys`: answers what `how` says, and keeps the requests it got. */
async function standIn(t) {
  const seen = [];
  let how = { status: 200, body: '{"waiting":1}' };
  const sockets = new Set();
  const server = http.createServer((req, res) => {
    seen.push({ method: req.method, url: req.url, headers: req.headers });
    if (how.hang) return;
    res.writeHead(how.status, { 'Content-Type': how.type || 'application/json' });
    res.end(how.body);
  });
  server.on('connection', (socket) => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { for (const socket of sockets) socket.destroy(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  // The page asks its own origin: here, the stand-in's.
  return { seen, base, say: (next) => { how = next; }, fetchFn: (url, init) => fetch(`${base}${url}`, init) };
}

test('it asks Croc once with the session’s cookie, and a 200 saying a key waits is the only yes', async (t) => {
  const croc = await standIn(t);
  assert.equal(await askKeys(croc.fetchFn), true);
  assert.equal(croc.seen.length, 1);
  assert.equal(croc.seen[0].method, 'GET');
  assert.equal(croc.seen[0].url, '/croc/api/keys');
  assert.match(croc.seen[0].headers.accept, /json/);
  for (const [say, expected] of [
    [{ status: 200, body: '{"waiting":3}' }, true],
    [{ status: 200, body: '{"waiting":0}' }, false],
    [{ status: 200, body: '{"waiting":"1"}' }, false],
    [{ status: 200, body: '{}' }, false],
    [{ status: 200, body: 'hello', type: 'text/plain' }, false],
    [{ status: 200, body: '' }, false],
    [{ status: 201, body: '{"waiting":1}' }, false],
    [{ status: 204, body: '' }, false],
    [{ status: 401, body: '{"error":"unauthorized"}' }, false],
    [{ status: 403, body: '{"waiting":1}' }, false],
    [{ status: 404, body: '{"error":"not_found"}' }, false],
    [{ status: 500, body: '{"waiting":1}' }, false],
  ]) {
    croc.say(say);
    assert.equal(await askKeys(croc.fetchFn), expected, `${say.status} ${say.body}`);
  }
});

test('a failure, or no answer in time, is a no: nothing thrown, nothing logged', async (t) => {
  const croc = await standIn(t);
  const logged = [];
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((name) => {
    const original = console[name];
    console[name] = (...args) => logged.push([name, ...args]);
    return () => { console[name] = original; };
  });
  try {
    // Nobody listening: the fetch itself fails.
    assert.equal(await askKeys((url, init) => fetch(`http://127.0.0.1:1${url}`, init)), false);
    // A fetch that throws whatever it likes, and a response that isn't one.
    assert.equal(await askKeys(() => { throw new TypeError('offline'); }), false);
    assert.equal(await askKeys(async () => { throw new Error('anything'); }), false);
    assert.equal(await askKeys(async () => ({ status: 200, json: async () => { throw new SyntaxError('bad'); } })), false);
    assert.equal(await askKeys(async () => null), false);
    // A request that hangs, as a weak signal does: given up on after its patience.
    croc.say({ hang: true });
    const started = Date.now();
    assert.equal(await askKeys(croc.fetchFn, { patience: 80 }), false);
    assert.ok(Date.now() - started < 3000, 'it did not wait for ever');
  } finally {
    for (const restore of spies) restore();
  }
  assert.deepEqual(logged, [], 'the console says nothing');
});

/* ----------------------------------- the page’s side ----------------------------------- */

/**
 * The shell's code for Croc's door (work.js, from its heading to the host's pages), run on stand-ins
 * for what it reads: the rail's button, the page's visibility, its window and places.js's question,
 * which each test answers when it likes.
 */
function door({ modules = ['tasks', 'notes', 'croc'], visibility = 'visible' } = {}) {
  const work = read('shell/work.js');
  const from = work.indexOf("/* ------------------------------- Croc's keyhole");
  const to = work.indexOf("/* --------------------------- the host's pages in a window");
  assert.ok(from > 0 && to > from, 'the door’s code is one section of work.js');
  const lit = new Set();
  const world = {
    CROC,
    byMount: new Map(),
    rail: { key: { hidden: true, setAttribute() {}, classList: { contains: () => lit.has('on'), remove: () => lit.delete('on'), toggle: (name, on) => (on ? lit.add('on') : lit.delete('on')) } } },
    t: (key) => key,
    document: { visibilityState: visibility },
    crocPage: { node: {} },
    pressed: [],
    dropped: [],
    asked: [],
    fetch: () => { throw new Error('the page’s own fetch is only passed along'); },
  };
  world.pressPage = (ev, page) => { world.pressed.push(page); };
  world.dropPage = (page) => { world.dropped.push(page); };
  world.askKeys = (fetchFn) => {
    assert.equal(typeof fetchFn, 'function', 'it asks with the page’s fetch');
    return new Promise((resolve) => { world.asked.push(resolve); });
  };
  const names = Object.keys(world);
  const code = new Function(...names, `${work.slice(from, to)}\nreturn { followKey, askKey, pressKey, takeModule, off: () => { crocOn = false; } };`)(...names.map((name) => world[name]));
  for (const mount of modules) code.takeModule({ mount });
  return { world, ...code, hidden: () => world.rail.key.hidden, glows: () => lit.has('on'), answer: (index, waiting) => world.asked[index](waiting) };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test('Croc is no module on the rail: it has its door, the others their places', () => {
  const page = door();
  assert.deepEqual([...page.world.byMount.keys()], ['tasks', 'notes'], 'not among the modules the rail and the windows draw');
  assert.equal(page.hidden(), true, 'until the modules are drawn');
  page.followKey();
  assert.equal(page.hidden(), false, 'whoever has Croc on has the door, key or no key');
});

test('the door glows while a key waits, and only then', async () => {
  const page = door();
  page.followKey();
  assert.equal(page.world.asked.length, 1, 'asked as the rail is drawn');
  assert.equal(page.glows(), false, 'dark while the answer is on its way');
  page.answer(0, true);
  await settle();
  assert.equal(page.glows(), true, 'a key waits');
  page.askKey();
  page.answer(1, false);
  await settle();
  assert.equal(page.glows(), false, 'none waits any more, or it could not be told');
  assert.equal(page.hidden(), false, 'and the door is still there');
});

test('without an active Croc nothing is asked and there is no door; turned off, its window goes', async () => {
  const without = door({ modules: ['tasks', 'notes', 'projects', 'next'] });
  without.followKey();
  await without.askKey();
  assert.equal(without.world.asked.length, 0, 'not one request');
  assert.equal(without.hidden(), true);
  // Croc turned off while the page is open: the door and its window go, and the next asking asks nothing.
  const page = door();
  page.followKey();
  page.answer(0, true);
  await settle();
  page.off();
  page.followKey();
  assert.equal(page.hidden(), true);
  assert.equal(page.glows(), false);
  assert.deepEqual(page.world.dropped, [page.world.crocPage]);
  await page.askKey();
  assert.equal(page.world.asked.length, 1, 'no more questions');
  // …and an answer that was still on its way when Croc went doesn't light it again.
  const late = door();
  late.askKey();
  late.off();
  late.followKey();
  late.answer(0, true);
  await settle();
  assert.equal(late.glows(), false);
});

test('a page out of sight asks nothing, and one question is on its way at a time', async () => {
  const away = door({ visibility: 'hidden' });
  away.followKey();
  away.askKey();
  assert.equal(away.world.asked.length, 0);
  away.world.document.visibilityState = 'visible';
  away.askKey();
  away.askKey();
  assert.equal(away.world.asked.length, 1, 'the second finds the first still on its way');
  away.answer(0, true);
  await settle();
  assert.equal(away.glows(), true);
  away.askKey();
  assert.equal(away.world.asked.length, 2, 'once answered, the next asks again');
});

test('pressed, the door opens Croc’s window and stops glowing; an answer that was on its way doesn’t light it again', async () => {
  const page = door();
  page.askKey();
  page.answer(0, true);
  await settle();
  assert.equal(page.glows(), true);
  page.askKey();
  page.pressKey({});
  assert.deepEqual(page.world.pressed, [page.world.crocPage], 'its window, as the calendar’s button opens the calendar’s');
  assert.equal(page.glows(), false, 'at once');
  page.answer(1, true);
  await settle();
  assert.equal(page.glows(), false, 'the answer asked before the press is about before it');
});

test('Croc’s window keeps nothing once closed: emptied at once, and taken away out of sight', () => {
  const work = read('shell/work.js');
  assert.match(work, /const crocPage = pageWindow\(\{[\s\S]*?gone: true,\s*\}\);/);
  assert.match(work, /if \(page\.gone && page\.frame\) page\.frame\.src = 'about:blank';/, 'the music stops as it closes');
  assert.match(work, /if \(page\.gone\) new MutationObserver\(\(\) => \{ if \(node\.hidden && !page\.shown && page\.node === node\) dropPage\(page\); \}\)/, 'and the next time it starts anew');
  assert.match(work, /const pageWindows = \[calendar, dayPage, crocPage\];/);
});

/* ---------------------------------- the rail, the texts ---------------------------------- */

test('the rail has the keyhole just before the sun, hidden, drawn like the other icons, asked as the page says', () => {
  const work = read('shell/work.js');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  assert.match(work, /key: el\('button', \{ type: 'button', class: 'cw-rail__button cw-rail__key', hidden: true, 'aria-expanded': 'false', onClick: \(ev\) => pressKey\(ev\) \}, keyholeIcon\(\)\),/);
  assert.match(body('drawRail'), /el\('div', \{ class: 'cw-rail__foot' \}, rail\.key, rail\.day, rail\.calendar, rail\.settings\)/, 'beside the sun, just before the calendar');
  assert.match(body('drawRail'), /paintRail\(\);\s*followKey\(\);/, 'asked each time the rail is drawn: at the start and with the modules');
  assert.match(body('paintRail'), /nameKey\(\);/, 'its name, with the language'); assert.match(body('nameKey'), /contains\('cw-rail__key--lit'\) \? t\('shell\.croc\.key'\) : 'Croc'/, 'what it says while it glows, from the catalog');
  // A keyhole: a circle with a tapered slot below it, on the kit's own icon (the same size and stroke).
  assert.match(body('keyholeIcon'), /const svg = icon\('notes'\);[\s\S]*setAttribute\('d', 'M15\.2 14\.1A6 6 0 1 0 8\.8 14\.1L7\.5 21h9z'\)/);
  // Asked each time the page is back in sight and every minute, which a page out of sight skips.
  assert.match(work, /document\.addEventListener\('visibilitychange', \(\) => \{\s*if \(document\.visibilityState !== 'visible'\) return;\s*refreshModules\(\);\s*askKey\(\);\s*\}\);\s*setInterval\(askKey, KEYS_EVERY_MS\);/);
  assert.match(work, /if \(!hasCroc\(\) \|\| document\.visibilityState !== 'visible' \|\| keyAsking\) return;/, 'no Croc, no request');
  assert.match(read('shell/places.js'), /export const KEYS_URL = '\/croc\/api\/keys';/);
});

test('the keyhole’s halo is Cronum’s yolk and pulses gently, but not under reduced motion; the phone’s bar fits with it', () => {
  const css = read('shell/shell.css');
  assert.match(css, /\.cw-rail__key--lit::before \{[^}]*#FFC21A[^}]*\}/, 'a halo of the yolk');
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.cw-rail__key--lit::before \{ animation: cw-key-pulse [^}]*\}\s*\}/, 'the pulse only for whoever hasn’t asked for less motion');
  assert.equal(css.split('cw-key-pulse').length - 1, 2, 'one animation: used once, defined once');
  assert.match(css, /@keyframes cw-key-pulse \{[^}]*opacity[^}]*scale[^}]*\}/);
  // The bar at its fullest (the sun, the keyhole, the calendar, Settings) on a 320 px phone:
  // the buttons at the foot give each other room instead of the last one leaving the screen.
  const phone = css.slice(css.indexOf('@media (max-width: 767.98px)'));
  assert.match(phone, /\.cw-rail__foot \{ min-width: 0; \}\s*\.cw-rail__foot \.cw-rail__button \{ min-width: 32px; \}/);
});

test('its name is in the five catalogs', () => {
  const names = {
    en: 'Croc has something for you', es: 'Croc tiene algo para ti', fr: 'Croc a quelque chose pour vous',
    de: 'Croc hat etwas für dich', it: 'Croc ha qualcosa per te',
  };
  for (const lang of LANGS) assert.equal(JSON.parse(read(`public/i18n/${lang}.json`))['shell.croc.key'], names[lang], lang);
});
