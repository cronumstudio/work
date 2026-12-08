/**
 * The calendar and the daily summary without a signal (public/js/page-copy.js): what this device
 * keeps of them and for whom, how a range is made of those kept, that signing out takes it with
 * every module's copy, that both pages show it with the kit's offline notice, and that they ask
 * again by themselves once the signal is back.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { memoryLocal } from '../server/suite/web/local.js';
// The page's days come from the web kit (../suite/days.js), found on disk here.
import '../server/suite/tools/web-resolve.mjs';

const { COPIES, RANGES, rangeFrom, pageCopies, whenBack } = await import('../public/js/page-copy.js');

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const LANGS = ['en', 'es', 'fr', 'de', 'it'];

/** An item of the calendar, from `start` to `end` (the same day when left out). */
const item = (id, start, end = start) => ({ module: 'tasks', type: 'task', id, title: `#${id}`, start, end, state: 'open' });
const MODULES = [{ mount: 'tasks', name: 'Tasks' }];
/** A range kept: `at` says which is newer. */
const kept = (from, to, items, at) => ({ kind: 'range', owner: 1, from, to, at, answer: { modules: MODULES, items, failed: [] } });

test('a range without a signal: made of the ranges kept that touch it, the newest first', () => {
  assert.equal(rangeFrom([], '2026-11-01', '2026-11-30'), null);
  assert.equal(rangeFrom([kept('2026-09-01', '2026-09-30', [item(1, '2026-09-10')], 1)], '2026-11-01', '2026-11-30'), null, 'none touches it');

  const october = kept('2026-10-01', '2026-10-31', [item(1, '2026-10-20'), item(2, '2026-10-30', '2026-11-03')], 1);
  const november = kept('2026-11-01', '2026-11-30', [item(3, '2026-11-11'), { ...item(2, '2026-10-30', '2026-11-04'), title: 'moved' }], 2);
  const answer = rangeFrom([october, november], '2026-10-25', '2026-11-15');
  assert.deepEqual(answer.items.map((i) => i.id).sort(), [2, 3], 'what is in sight, once each');
  assert.equal(answer.items.find((i) => i.id === 2).title, 'moved', 'from the newest range that has it');
  assert.deepEqual(answer.modules, MODULES);
  assert.deepEqual(answer.failed, []);
  assert.equal(answer.at, 2);
});

test('an item a newer range had all its days in sight without is gone since', () => {
  const before = kept('2026-11-01', '2026-11-30', [item(1, '2026-11-11'), item(2, '2026-11-20')], 1);
  const after = kept('2026-11-08', '2026-11-14', [], 2);
  const ids = rangeFrom([before, after], '2026-11-01', '2026-11-30').items.map((i) => i.id);
  assert.deepEqual(ids, [2], 'the 11th was asked again and came empty; the 20th was not asked again');
});

test('the copies: kept for whom they are, and nothing of somebody else', async () => {
  const copies = pageCopies(memoryLocal());
  assert.equal(await copies.person(), null);
  await copies.keepPerson({ id: 1, name: 'Ana', email: 'ana@example.com', prefs: { tz: 'Europe/Madrid', theme: 'dark' } });
  assert.deepEqual(await copies.person(), { id: 1, prefs: { tz: 'Europe/Madrid' } }, 'only what a start needs');

  const day = { date: '2026-11-11', modules: MODULES, overdue: [], today: [{ id: 1 }], done: [], failed: [] };
  await copies.keepDay(1, day);
  assert.deepEqual((await copies.day(1)).answer, day);
  assert.equal(await copies.day(2), null, 'not for somebody else');
  await copies.keepDay(1, { ...day, today: [], failed: ['tasks'] });
  assert.deepEqual((await copies.day(1)).answer, day, 'an answer missing a module is not kept over a whole one');

  await copies.keepRange(1, '2026-11-01', '2026-11-30', { modules: MODULES, items: [item(1, '2026-11-11')], failed: [] });
  assert.deepEqual((await copies.range(1, '2026-11-10', '2026-11-12')).items.map((i) => i.id), [1]);
  assert.equal(await copies.range(2, '2026-11-10', '2026-11-12'), null);

  // Somebody else signed in on this device: what was kept for the one before goes.
  await copies.keepPerson({ id: 2 });
  assert.equal(await copies.day(1), null);
  assert.equal(await copies.range(1, '2026-11-10', '2026-11-12'), null);
  assert.deepEqual(await copies.person(), { id: 2, prefs: { tz: null } });
});

test('the calendar keeps its newest ranges only', async () => {
  const local = memoryLocal();
  const copies = pageCopies(local);
  for (let i = 0; i < RANGES + 5; i++) {
    const day = `2026-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + i).padStart(2, '0')}`;
    await copies.keepRange(1, day, day, { modules: MODULES, items: [item(i, day)], failed: [] });
  }
  const ranges = (await local.entries(COPIES.store)).filter(([, value]) => value.kind === 'range');
  assert.equal(ranges.length, RANGES);
});

test('a browser that keeps nothing fails nothing', async () => {
  const broken = { get: async () => { throw new Error('blocked'); }, put: async () => { throw new Error('blocked'); }, delete: async () => {}, entries: async () => { throw new Error('blocked'); } };
  const copies = pageCopies(broken);
  await copies.keepPerson({ id: 1 });
  await copies.keepDay(1, { modules: [] });
  await copies.keepRange(1, '2026-11-01', '2026-11-30', { items: [] });
  assert.equal(await copies.person(), null);
  assert.equal(await copies.day(1), null);
  assert.equal(await copies.range(1, '2026-11-01', '2026-11-30'), null);
});

test('signing out takes the copies with every module’s', () => {
  assert.match(`${COPIES.app}-local`, /-local$/);
  // suite-core's clearDeviceCopies: every IndexedDB database whose name ends in -local.
  assert.match(read('server/suite/web/signin.js'), /export async function clearDeviceCopies[\s\S]{0,700}endsWith\('-local'\)/);
});

test('back with the signal: asked again once, by the browser, the shell or the clock', async () => {
  const fake = () => {
    const win = new EventTarget();
    win.navigator = { onLine: true };
    const doc = new EventTarget();
    doc.visibilityState = 'visible';
    return { win, doc };
  };

  let { win, doc } = fake();
  let asked = 0;
  whenBack(() => { asked += 1; }, { win, doc, every: 60000 });
  win.dispatchEvent(new Event('online'));
  win.dispatchEvent(new Event('online'));
  assert.equal(asked, 1, 'once');

  ({ win, doc } = fake());
  asked = 0;
  win.navigator.onLine = false;
  const stop = whenBack(() => { asked += 1; }, { win, doc, every: 60000 });
  win.dispatchEvent(new Event('cw-shown'));
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(asked, 0, 'shown again with the browser still offline: it waits');
  win.navigator.onLine = true;
  win.dispatchEvent(new Event('cw-shown'));
  assert.equal(asked, 1, 'shown again in Work’s window');
  stop();

  ({ win, doc } = fake());
  asked = 0;
  await new Promise((resolve) => {
    whenBack(() => { asked += 1; resolve(); }, { win, doc, every: 10 });
  });
  assert.equal(asked, 1, 'the server out of reach while the browser has a signal: the clock asks again');
});

test('both pages show what was kept with the kit’s notice, and ask again once the signal is back', () => {
  for (const [file, retry] of [['public/js/today.js', 'today.retry'], ['public/js/calendar.js', 'calendar.retry']]) {
    const code = read(file);
    assert.match(code, /pageCopies\(openLocal\(COPIES\.app, \[COPIES\.store\]\)\)/, `${file}: the copies`);
    // Who it starts for, the same for both (page-start.js): without a signal, the person kept; nobody kept, needsSignal.
    assert.match(code, new RegExp(`const user = await startPage\\(\\{ app: APP, copies, retry: '${retry.replace('.', '\\.')}' \\}\\);\\s*if \\(!user\\) return;`), `${file}: a start without a signal`);
    assert.match(code, /t\('kit\.offline\.banner', \{ n: 0 \}\)/, `${file}: the kit's notice`);
    assert.match(code, /waiting \?\?= whenBack\(/, `${file}: asked again once back`);
  }
  const start = read('public/js/page-start.js');
  assert.match(start, /import \{ api, SessionExpired, Offline \} from '\.\.\/suite\/api\.js'/, 'no signal and a session gone, told apart');
  assert.match(start, /if \(offline\) user = await copies\.person\(\);\s*if \(offline && !user\) \{\s*needsSignal\(t\(retry\)\);\s*return null;\s*\}/, 'nobody kept: it needs the signal');
  assert.match(start, /if \(!offline\) copies\?\.keepPerson\(user\);/, 'kept only with the server’s word');
  assert.match(start, /whenBack\(again\);/, 'and the page anew once it is back');
  // The notice and what needs the signal, in every language (the kit's own words).
  for (const lang of LANGS) {
    const kit = JSON.parse(read(`server/suite/i18n/${lang}.json`));
    assert.ok(kit['kit.offline.banner']?.['=0'] && kit['kit.offline.title'] && kit['kit.offline.server'], `${lang}: kit.offline`);
  }
});
