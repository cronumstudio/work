/**
 * The one-document shell (shell/, CLAUDE.md «One-document shell»): the app's start and what it adds
 * to the host's options; and what the page decides as plain data (places.js, cards.js,
 * live-hub.js), read here as the browser reads it.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startApp } from '../server/suite/tools/test-kit.mjs';
import { withShell, SHELL_DIR, SHELL_AT } from '../server/shell.js';
import {
  placeOf, parseRef, linkRoute, encodeWindows, decodeWindows, visibleOf, viewOf, viewsFor, VIEWS,
  keepAvailable, layoutWith, replaceIn, showInstead, pickerOptions, decideOpen, moduleOfFrom, creatableOf, startRecord,
  readStartRecord, firstRun, startLayout, afterFailure, RELOAD_GAP_MS, SHEETS,
} from '../shell/places.js';
import {
  startWith, checkLater, holdUntilReady, inTime, whenCalm, START_PATIENCE_MS, CHECK_PATIENCE_MS, RETRY_FIRST_MS, RETRY_MAX_MS,
} from '../shell/starting.js';
import { shellAddress } from '../public/js/split-layout.js';
import { createCards } from '../shell/cards.js';
import { createLiveHub } from '../shell/live-hub.js';
import { liveSource } from '../server/suite/web/live.js';
import { applyColumns } from '../server/suite/web/windows.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const MOUNTS = ['tasks', 'projects', 'next', 'notes'];

/* --------------------------------- the server --------------------------------- */

test('each module’s windows get the sheets its own page links, past the kit’s', () => {
  for (const module of MOUNTS) {
    const page = fs.readFileSync(path.join(ROOT, 'modules', module, 'public', 'index.html'), 'utf8');
    const linked = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]).filter((href) => !href.startsWith('suite/'));
    assert.deepEqual(SHEETS[module], linked, module);
  }
});

test('the host gets the shell’s pages, scoped sheets and one live channel', () => {
  const options = { config: {}, modules: [], watchRoot: ROOT };
  const on = withShell(options);
  assert.notEqual(on, options);
  assert.deepEqual(Object.keys(options), ['config', 'modules', 'watchRoot'], 'nothing changed in the options given');
  assert.deepEqual(on.pages, [{ at: '/w/', dir: SHELL_DIR, root: { except: ['modules', 'tour'] } }], 'and the app’s start, but for /?modules and /?tour');
  assert.equal(on.scopedSheets, true);
  assert.equal(on.liveAll, true);
  // The modules' pages may be framed by the host's own: a window that can't mount one frames it.
  assert.equal(on.framedModules, true);
  assert.equal(SHELL_AT, '/w/');
  for (const file of ['index.html', 'work.js', 'shell.css', 'places.js', 'cards.js', 'live-hub.js', 'fresh.js', 'starting.js', 'links-agent.js', 'perf.js', 'owner.js']) {
    assert.ok(fs.existsSync(path.join(SHELL_DIR, file)), file);
  }
  assert.match(fs.readFileSync(path.join(ROOT, 'Dockerfile'), 'utf8'), /^COPY shell \.\/shell$/m, 'the image has the shell');
});

/** Cronum Work on a temporary DATA_DIR and a port of its own (the suite's test kit), stopped after the test. */
async function startWork(t, env = {}) {
  const app = await startApp(path.join(ROOT, 'server', 'index.js'), {
    prefix: 'work-shell-',
    env: { ADMIN_USER: 'admin', ADMIN_PASSWORD: 'work-test-password', MODULES: '', ...env },
  });
  t.after(app.stop);
  if (app.down) throw new Error(`Cronum Work did not start: ${app.down}\n${app.log}`);
  return { base: app.base };
}

test('the shell answers at /w/, and nothing else under it', async (t) => {
  const { base } = await startWork(t);
  const page = await fetch(`${base}/w/`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);
  assert.match(await page.text(), /<script type="module" src="\/w\/work\.js"><\/script>/);
  for (const file of ['work.js', 'places.js', 'links-agent.js', 'shell.css']) assert.equal((await fetch(`${base}/w/${file}`)).status, 200, file);
  assert.equal((await fetch(`${base}/w/nothing.js`)).status, 404);
  assert.equal((await fetch(`${base}/suite/windows.js`)).status, 200, 'the windows come from the kit');
  const scoped = await fetch(`${base}/notes/css/app.css?scope=work`);
  assert.equal(scoped.status, 200);
  assert.match(await scoped.text(), /@scope \(\[data-module="notes"\]/);
  const panel = await fetch(`${base}/next/css/panel.css?scope=work`);
  assert.equal(panel.status, 200, 'a module’s second sheet, scoped as its first');
  assert.match(await panel.text(), /@scope \(\[data-module="next"\][\s\S]*step-card__ai/);
  assert.equal((await fetch(`${base}/api/events?all`)).status, 401, 'one channel for all, for whoever signed in');
});

test('the app starts on the shell: / opens it, /?modules the home that chooses modules', async (t) => {
  const { base } = await startWork(t);
  const start = await fetch(`${base}/`, { redirect: 'manual' });
  assert.equal(start.status, 200);
  assert.match(await start.text(), /<script type="module" src="\/w\/work\.js"><\/script>/, 'the installed app opens on its windows');
  assert.match(await (await fetch(`${base}/?w=notes:%23%2Fall`)).text(), /\/w\/work\.js/, 'with the windows its address names');
  const home = await fetch(`${base}/?modules`, { redirect: 'manual' });
  assert.doesNotMatch(await home.text(), /\/w\/work\.js/, 'choosing the modules is the home’s, as Settings links it');
});

/* --------------------------------- the address -------------------------------- */

test('a module’s address is a module and a route; a link in a window stays in it', () => {
  assert.deepEqual(placeOf('/tasks/list/12', MOUNTS), { module: 'tasks', route: 'list/12' });
  assert.deepEqual(placeOf('/tasks/list/12?search=x#t', MOUNTS), { module: 'tasks', route: 'list/12?search=x#t' });
  assert.deepEqual(placeOf('/notes/#/n/55', MOUNTS), { module: 'notes', route: '#/n/55' });
  assert.deepEqual(placeOf('/next/', MOUNTS), { module: 'next', route: '' });
  assert.deepEqual(placeOf('/next', MOUNTS), { module: 'next', route: '' });
  assert.deepEqual(placeOf('https://work.example/notes/#/n/1', MOUNTS, 'https://work.example'), { module: 'notes', route: '#/n/1' });
  assert.equal(placeOf('https://elsewhere.example/notes/', MOUNTS, 'https://work.example'), null, 'another site');
  assert.equal(placeOf('/admin', MOUNTS), null);
  assert.equal(placeOf('/focus/x', MOUNTS), null, 'not a module of this host');
  assert.deepEqual(parseRef('tasks:task:389'), { module: 'tasks', kind: 'task', id: '389' });
  assert.equal(parseRef('tasks:task'), null);
  assert.equal(linkRoute('#/p/12', '#/p/3'), '#/p/12', 'a hash app');
  assert.equal(linkRoute('#/p/12', ''), '#/p/12');
  assert.equal(linkRoute('#done', 'list/12'), 'list/12#done', 'a path app keeps its path');
  assert.equal(linkRoute('#x', 'list/12#y'), 'list/12#x');
  assert.equal(moduleOfFrom('notes', MOUNTS), 'notes');
  assert.equal(moduleOfFrom('next:step:4', MOUNTS), 'next');
  assert.equal(moduleOfFrom('/tasks/list/1', MOUNTS), 'tasks');
  assert.equal(moduleOfFrom(null, MOUNTS), null);
});

test('the browser’s address mirrors the windows, and reading it back gives them again', () => {
  const wins = [{ module: 'tasks', route: 'list/12' }, { module: 'notes', route: '#/n/55' }];
  assert.equal(encodeWindows(wins, 'tasks'), '?w=tasks:list/12|notes:%23/n/55', 'a hash can’t end the address');
  assert.equal(encodeWindows(wins, 'notes'), '?w=tasks:list/12|notes:%23/n/55&f=notes');
  assert.equal(encodeWindows([]), '');
  assert.deepEqual(decodeWindows('?w=tasks:list/12|notes:%23/n/55', MOUNTS), { wins, focus: 'tasks' });
  assert.deepEqual(decodeWindows('?w=tasks:list/12|notes:%23/n/55&f=notes', MOUNTS), { wins, focus: 'notes' });
  // Whatever a route holds comes back as it was.
  const odd = [{ module: 'tasks', route: 'list/1?q=a&b=c|d#e f' }, { module: 'next', route: '#/p/1?x=%20' }];
  assert.deepEqual(decodeWindows(encodeWindows(odd), MOUNTS).wins, odd);
  // An address bar that wrote | as %7C, a module of another host, one twice, a broken escape.
  assert.deepEqual(decodeWindows('?w=tasks:list/1%7Cnotes:%23/n/2', MOUNTS).wins.map((w) => w.module), ['tasks', 'notes']);
  assert.deepEqual(decodeWindows('?w=focus:x|notes:|notes:%23/a|next:%E0%A4%A', MOUNTS),
    { wins: [{ module: 'notes', route: '' }, { module: 'next', route: '' }], focus: 'notes' });
  assert.deepEqual(decodeWindows('?perf', MOUNTS), { wins: [], focus: null });
  assert.deepEqual(decodeWindows('?w=notes:%23/n/5&f=tasks', MOUNTS).focus, 'notes', 'a focus not among them');
});

/* ---------------------------------- the layout --------------------------------- */

const two = { cols: [{ w: 1, wins: ['tasks'] }, { w: 2, wins: ['notes'] }], focus: 'notes' };
const grid = { cols: [{ w: 1, wins: ['tasks', 'projects'] }, { w: 1, wins: ['next', 'notes'] }], focus: 'next' };

test('layouts: what they show, their view, the rail’s views, and what an address or an install keeps of them', () => {
  assert.deepEqual(visibleOf(grid), ['tasks', 'projects', 'next', 'notes']);
  assert.deepEqual(visibleOf(null), []);
  assert.equal(viewOf(grid), '2x2');
  assert.equal(viewOf(two), '2');
  assert.equal(viewOf({ cols: [] }), '1');
  assert.equal(viewOf({ cols: [{ wins: ['tasks'] }, { wins: ['next', 'notes'] }] }), '3l', 'one big beside two stacked');
  assert.equal(viewOf({ cols: [{ wins: ['tasks', 'next'] }, { wins: ['notes'] }, { wins: ['projects'] }] }), null, 'one only dragging makes');
  // The panel's eight, in its order, each a shape windows.js columns() takes: the windows slide to it.
  assert.deepEqual(VIEWS.map((view) => view.id), ['1', '2', '2r', '3', '3l', '3r', '4', '2x2']);
  assert.deepEqual(VIEWS.map((view) => view.windows), [1, 2, 2, 3, 3, 3, 4, 4]);
  for (const view of VIEWS) {
    assert.equal(viewOf(applyColumns(view.shape, MOUNTS, null)), view.id, `${view.id} is drawn as itself`);
  }
  // As many windows as modules at most, and those wider than the desk holds, dimmed.
  assert.deepEqual(viewsFor(2).map((view) => view.id), ['1', '2', '2r']);
  assert.deepEqual(viewsFor(1).map((view) => view.id), ['1']);
  assert.deepEqual(viewsFor(0).map((view) => view.id), ['1']);
  assert.equal(viewsFor(5).length, 8);
  assert.deepEqual(viewsFor(4, 2).filter((view) => !view.fits).map((view) => view.id), ['3', '4']);
  assert.ok(viewsFor(4).every((view) => view.fits));
  const four = { cols: MOUNTS.map((m) => ({ w: 1, wins: [m] })), focus: 'next' };
  const toGrid = applyColumns(VIEWS.find((view) => view.id === '2x2').shape, MOUNTS, four);
  assert.equal(viewOf(toGrid), '2x2');
  assert.deepEqual(toGrid.cols.map((c) => c.wins), [['tasks', 'next'], ['projects', 'notes']], 'in reading order: the top row the first two');
  assert.equal(toGrid.focus, 'next');
  assert.equal(viewOf(applyColumns([1, 1, 1, 1], MOUNTS, toGrid)), '4');
  // From three columns, one big and two stacked: the first stays big.
  const three = { cols: ['tasks', 'notes', 'next'].map((m) => ({ w: 1, wins: [m] })), focus: 'tasks' };
  assert.deepEqual(applyColumns([1, 2], MOUNTS, three).cols.map((c) => c.wins), [['tasks'], ['notes', 'next']]);
  // A module this install doesn't have (or the person turned off) leaves its place.
  assert.deepEqual(keepAvailable(grid, ['tasks', 'next']), { cols: [{ w: 1, wins: ['tasks'] }, { w: 1, wins: ['next'] }], focus: 'next' });
  assert.deepEqual(keepAvailable(two, ['tasks']), { cols: [{ w: 1, wins: ['tasks'] }], focus: 'tasks' }, 'the focus moves to one in sight');
  assert.equal(keepAvailable(two, ['next']), null);
  assert.equal(keepAvailable(undefined, MOUNTS), null);
  // The address's windows in the layout's shape when they fit it, one column each otherwise.
  assert.deepEqual(layoutWith(two, ['next', 'tasks'], 'tasks'), { cols: [{ w: 1, wins: ['next'] }, { w: 2, wins: ['tasks'] }], focus: 'tasks' });
  assert.deepEqual(layoutWith(grid, ['notes'], 'x'), { cols: [{ w: 1, wins: ['notes'] }], focus: 'notes' });
  assert.deepEqual(layoutWith(null, ['notes', 'next']).cols.map((c) => c.wins), [['notes'], ['next']]);
  assert.deepEqual(replaceIn(two, 'tasks', 'next'), { cols: [{ w: 1, wins: ['next'] }, { w: 2, wins: ['notes'] }], focus: 'next' });
});

test('the layout to start with: an address that names windows of the device’s layout keeps it, and only moves the focus', () => {
  const kept = { cols: [{ w: 1, wins: ['tasks', 'next'] }, { w: 1, wins: ['projects', 'notes'] }], focus: 'tasks' };
  // A phone's address names the window in sight only: reloaded, the 2×2 stays for when it widens.
  assert.deepEqual(startLayout(kept, { wins: [{ module: 'notes', route: '#/n/5' }], focus: 'notes' }), { ...kept, focus: 'notes' });
  assert.deepEqual(startLayout(kept, { wins: [{ module: 'next', route: '' }, { module: 'tasks', route: '' }], focus: 'next' }), { ...kept, focus: 'next' });
  // A window the layout doesn't have: the address's windows, in its shape when they fit.
  const two = { cols: [{ w: 1, wins: ['tasks'] }, { w: 2, wins: ['notes'] }], focus: 'tasks' };
  assert.deepEqual(startLayout(two, { wins: [{ module: 'next', route: '' }], focus: 'next' }), layoutWith(two, ['next'], 'next'));
  assert.deepEqual(startLayout(null, { wins: [{ module: 'next', route: '' }], focus: 'next' }), layoutWith(null, ['next'], 'next'));
  assert.equal(startLayout(kept, { wins: [], focus: null }), kept, 'no address: the device’s');
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.match(work, /return startLayout\(kept, fromAddress\)/);
});

test('the old split view opens the shell with what it showed (work.split): its address as the shell’s', () => {
  assert.equal(shellAddress({ layout: 3, panes: ['notes', 'tasks', 'next', 'projects'] }, ['tasks', 'notes', 'next', 'projects']), '/?w=notes|tasks|next');
  assert.equal(shellAddress({ layout: 2, panes: ['notes', 'notes', 'gone'] }, ['notes', 'tasks']), '/?w=notes');
  assert.equal(shellAddress({}, ['tasks']), '/', 'nothing kept: the shell as it is');
  assert.equal(shellAddress({ layout: '4', panes: ['tasks', 'notes', 'next', 'projects'] }, MOUNTS), '/?w=tasks|notes|next|projects', 'four in a grid');
  assert.equal(shellAddress({ layout: 1, panes: ['next', 'notes', 'tasks'] }, MOUNTS), '/?w=next|notes', 'one alone was a module’s own page: two');
  assert.equal(shellAddress({ layout: 'x', panes: ['next', 'notes', 'tasks'] }, MOUNTS), '/?w=next|notes', 'two side by side, else');
  const js = fs.readFileSync(path.join(ROOT, 'public/js/split.js'), 'utf8');
  assert.match(js, /if \(!user\) await signIn\(/, 'signed in first, as before');
  assert.match(js, /window\.location\.replace\(shellAddress\(read\(\), modules\.filter\(\(m\) => m\.active\)\.map\(\(m\) => m\.mount\)\)\);/);
  assert.match(js, /^const KEY = 'work\.split';$/m);
});

test('a page that ran for days: after a newer worker took it, what it would load late is the new version instead', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.match(work, /const newCode = watchNewCode\(\{/);
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  assert.match(body('mountWindow'), /if \(laterCode\(\)\) return/, 'a module’s first mount');
  assert.match(body('hostSettings'), /if \(laterCode\(\)\) return/, 'the account’s Settings');
  assert.match(work, /load: async \(module\) => \{\s*if \(newCode\.stale\(\)\) return null;/, 'a hidden module’s copy');
});

test('a notice tapped with Work open opens its window in the shell, tapped while the start waits too; a new window opens the shell with it', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.match(work, /navigator\.serviceWorker\?\.addEventListener\('message', \(ev\) => \{\s*if \(ev\.data\?\.type === 'notification-open' && typeof ev\.data\.url === 'string'\) notices\.take\(ev\.data\.url\);/);
  // Audit of 6/11: heard only at the end of start(), a notice tapped while it waited
  // for the server was lost. Now from the page's first moment, held, and opened once there are windows.
  const listens = work.indexOf("navigator.serviceWorker?.addEventListener('message'");
  const start = work.slice(work.indexOf('async function start()'));
  assert.ok(listens > 0 && listens < work.indexOf('async function start()'), 'at the page’s first moment, before any wait');
  assert.match(work, /^const notices = holdUntilReady\(\);$/m);
  assert.ok(start.indexOf('createWindows(') < start.indexOf('notices.ready(open);'), 'opened once the windows are there');
  assert.ok(start.indexOf('if (OPENING) open(OPENING);') < start.indexOf('notices.ready(open);'), 'after the address’s: the one tapped last has the focus');
  const opened = [];
  const held = holdUntilReady();
  held.take('/tasks/list/3');
  held.take('/today/?v=done');
  assert.deepEqual(opened, [], 'nothing while the start waits');
  held.ready((url) => opened.push(url));
  assert.deepEqual(opened, ['/tasks/list/3', '/today/?v=done'], 'in the order they were tapped');
  held.take('/notes/#/n/5');
  assert.deepEqual(opened.at(-1), '/notes/#/n/5', 'and at once from then on');
  // Read when the page loads: the first mirror() writes the windows' address over `?open=` (read
  // after it, it was lost and the shell opened on the windows of last time).
  assert.match(work, /^const OPENING = new URLSearchParams\(window\.location\.search\)\.get\('open'\);$/m);
  assert.match(work, /if \(OPENING\) open\(OPENING\);/);
  assert.doesNotMatch(work, /async function start\([\s\S]*\.get\('open'\)/, 'never read again once start() wrote the address');
});

test("in Work's app, the shell tells the app it is drawn: the bridge's ready, which no mounted or framed module sends", () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.match(work, /^import \{ nativeReady(, \w+)* \} from '\.\.\/suite\/native\.js';$/m);
  assert.match(work, /perf\.ready\(\);\s*(\/\/.*\s*)*nativeReady\(\);\s*\}/, 'at the end of start(), once the shell is drawn');
});

test('the copies of the modules not on screen: their fresh.js, not their whole app; nothing again on coming back', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.match(work, /import\(`\/\$\{module\}\/js\/fresh\.js`\)/, 'a small entry of its own');
  // What the live channel missed it says itself (onChange after a cut, onResync): nothing on visibility or signal.
  assert.doesNotMatch(work, /fresh\.everything\(/);
});

test('the calendar put away asks nothing on each change: it notes them, and asks once when it shows again', () => {
  // The block it shares with the day's page (page-fresh.js, tested in page-fresh.test.js).
  const cal = fs.readFileSync(path.join(ROOT, 'public/js/calendar.js'), 'utf8');
  assert.match(cal, /const fresh = stayFresh\(\{ refresh, modules: \(\) => state\.modules, newDay: \(\) => todayOf\(\) !== today, registry: workRegistry \}\);/);
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  // Its window is one of the host's pages in a window, as the day's (work.js pageWindow): told when it shows again.
  assert.match(work, /frame\.contentWindow\?\.dispatchEvent\(new Event\('cw-shown'\)\)/);
  assert.match(work, /const calendar = pageWindow\(\{\s*win: 'calendar', kind: 'cal', iconName: 'calendar'/);
});

test('a sheet that didn’t come is asked again with the window’s next try; code that came isn’t run twice', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const fn = work.slice(work.indexOf('function loadSheets('), work.indexOf('\n}\n', work.indexOf('function loadSheets(')));
  // Kept resolved, the module stayed without styles all the session.
  assert.match(fn, /link\.addEventListener\('error', \(\) => \{\n\s+sheets\.delete\(href\);\n\s+link\.remove\(\);\n\s+reject\(/);
  assert.match(fn, /href: tries \? `\$\{href\}&try=\$\{tries\}` : href/);
  assert.match(work, /import\(`\/\$\{module\}\/js\/main\.js\$\{win\.codeTries \? `\?try=\$\{win\.codeTries\}` : ''\}`\)\.catch\(\(err\) => \{\n\s+win\.codeTries = \(win\.codeTries \|\| 0\) \+ 1;/);
  assert.match(work, /loadSheets\(module, win\.tries \|\| 0\),/);
});

test('a module that couldn’t open: the page anew the first time, when it interrupts nobody and never in a loop', () => {
  // A file of its code that failed stays failed in the page: trying again there asks only for main.js
  // (on a new device's first sign-in, only closing the app opened Tasks and Notes).
  const now = 1_000_000;
  assert.equal(afterFailure({ tries: 1, now }), 'reload', 'nothing else open, a signal, no reload just now');
  assert.equal(afterFailure({ tries: 1, othersOpen: true, now }), 'retry', 'another module open: nobody loses what they were doing');
  assert.equal(afterFailure({ tries: 1, online: false, now }), 'retry', 'offline a reload may leave no page');
  assert.equal(afterFailure({ tries: 1, reloadedAt: now - 5000, now }), 'retry', 'it just reloaded for this');
  assert.equal(afterFailure({ tries: 1, reloadedAt: now - RELOAD_GAP_MS - 1, now }), 'reload', 'a while ago is another time');
  assert.equal(afterFailure({ tries: 1, reloadedAt: now + 5000, now }), 'reload', 'a clock moved back says nothing');
  assert.equal(afterFailure({ tries: 2, now }), 'show', 'then it says so, with its buttons');

  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  assert.match(body('failed'), /const next = reloading \? 'reload' : afterFailure\(\{/, 'two windows that fail share one reload');
  assert.match(body('failed'), /if \(navigator\.onLine !== false\) reloadFor\(win\);/, 'Retry loads the page anew');
  assert.match(body('reloadFor'), /sessionStorage\.setItem\(RELOADED_KEY, String\(Date\.now\(\)\)\)/);
  assert.match(body('reloadFor'), /applyUpdate\(\);/, 'waiting for a worker’s copy coming in');
});

test('opening something: its module’s window, else the least recently used other one, else in place', () => {
  const used = new Map([['tasks', 5], ['projects', 1], ['next', 9], ['notes', 3]]);
  assert.deepEqual(decideOpen({ module: 'notes', layout: two, from: 'tasks', used }), { how: 'here' });
  assert.deepEqual(decideOpen({ module: 'next', layout: two, from: 'tasks', used }), { how: 'replace', target: 'notes' }, 'not the one it came from');
  assert.deepEqual(decideOpen({ module: 'next', layout: two, from: 'notes', used }), { how: 'replace', target: 'tasks' });
  const three = { cols: [{ w: 1, wins: ['tasks'] }, { w: 1, wins: ['projects'] }, { w: 1, wins: ['notes'] }], focus: 'tasks' };
  assert.deepEqual(decideOpen({ module: 'next', layout: three, from: 'tasks', used }), { how: 'replace', target: 'projects' }, 'the least recently used');
  assert.deepEqual(decideOpen({ module: 'next', layout: three, from: 'tasks', used: new Map() }), { how: 'replace', target: 'projects' }, 'never used: the first of the others');
  assert.deepEqual(decideOpen({ module: 'next', layout: three, used: new Map([['tasks', 2], ['projects', 3]]) }), { how: 'replace', target: 'notes' });
  const one = { cols: [{ w: 1, wins: ['tasks'] }], focus: 'tasks' };
  assert.deepEqual(decideOpen({ module: 'notes', layout: one, from: 'tasks', used }), { how: 'switch' });
  assert.deepEqual(decideOpen({ module: 'tasks', layout: one, used }), { how: 'here' });
  assert.deepEqual(decideOpen({ module: 'notes', layout: two, used, single: true }), { how: 'switch' }, 'a phone: one at a time');
});

test('what the shell changes itself writes the address once, as a step Back undoes', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  // The focus windows.js announces meanwhile (onFocus → focused) doesn't replace the address first.
  assert.match(work, /function focused\(module\) \{[\s\S]*?if \(!steering\) mirror\(\);\n\}/);
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  for (const name of ['open', 'choose', 'setLayout', 'showIn']) {
    const fn = body(name);
    assert.match(fn, /steer\(\(\) =>/, `${name} steers the windows`);
    assert.ok(fn.indexOf('steer(') < fn.indexOf('mirror({ push: true })'), `${name} pushes the address after`);
  }
  // The rail's views through columns(), which slides them; set() would snap.
  assert.match(body('setLayout'), /windows\.columns\(view\.shape, byUse\(\)\)/);
  // Its one button opens their panel: as many as the modules, and one the desk can't hold dimmed, not squeezed.
  assert.match(body('pickView'), /viewsFor\(mounts\(\)\.length, fitColumns\(desk\.clientWidth\)\)/);
  assert.match(body('pickView'), /if \(!view\.fits\) return;\s+closeMenu\(\);\s+setLayout\(view\);/);
});

test('the arrow on a window’s head: every module, a line, the host’s pages, and each thing in one window at a time', () => {
  const layout = { cols: [{ w: 1, wins: ['tasks'] }, { w: 2, h: 0.3, wins: ['calendar', 'notes'] }], focus: 'tasks' };
  const options = pickerOptions({ modules: MOUNTS, pages: ['calendar', 'today'], layout, showing: 'tasks' });
  assert.deepEqual(options.map((o) => (o === 'separator' ? o : o.name)), [...MOUNTS, 'separator', 'calendar', 'today']);
  assert.deepEqual(options.filter((o) => o.current).map((o) => o.name), ['tasks']);
  assert.deepEqual(options.filter((o) => o.elsewhere).map((o) => o.name), ['notes', 'calendar']);
  assert.ok(!pickerOptions({ modules: MOUNTS, pages: [], layout, showing: 'tasks' }).includes('separator'), 'no pages, no line');

  const gone = showInstead(layout, 'tasks', 'today');
  assert.deepEqual(gone.cols.map((c) => c.wins), [['today'], ['calendar', 'notes']], 'out of sight: it takes the place');
  assert.equal(gone.focus, 'today');
  const traded = showInstead(layout, 'tasks', 'notes');
  assert.deepEqual(traded.cols.map((c) => c.wins), [['notes'], ['calendar', 'tasks']], 'in another window: they trade places');
  assert.deepEqual(traded.cols.map((c) => [c.w, c.h]), [[1, undefined], [2, 0.3]], 'the layout stays as it was');
  assert.equal(showInstead(layout, 'tasks', 'tasks'), layout);

  // A page on the desk is named as a module is, and the address opens it again.
  const names = [...MOUNTS, 'calendar', 'today'];
  const query = encodeWindows([{ module: 'today', route: '' }, { module: 'tasks', route: 'list/12' }], 'tasks');
  assert.deepEqual(decodeWindows(query.slice(1), names), { wins: [{ module: 'today', route: '' }, { module: 'tasks', route: 'list/12' }], focus: 'tasks' });
  assert.deepEqual(decodeWindows(query.slice(1), MOUNTS).wins, [{ module: 'tasks', route: 'list/12' }], 'a phone names modules only');
  assert.deepEqual(keepAvailable(layout, names).cols.map((c) => c.wins), [['tasks'], ['calendar', 'notes']]);

  for (const lang of ['es', 'en', 'fr', 'de', 'it']) {
    const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, `public/i18n/${lang}.json`), 'utf8'));
    for (const key of ['shell.pick.title', 'shell.pick.elsewhere']) assert.ok(catalog[key], `${lang}: ${key}`);
  }
});

test('a page with a place on the desk: asked for, it goes there; a phone and a page without one keep the window over the desk', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  assert.match(body('showPage'), /phone\.matches \|\| !visibleOf\(windows\.layout\)\.includes\(page\.win\)/);
  for (const name of ['open', 'pressPage']) assert.match(body(name), /showPage\(/, `${name} asks for its place first`);
  assert.doesNotMatch(body('open'), /openPage\(/);
  // Only what is on the desk may be shown besides the modules, or a phone's tabs would always list them.
  assert.match(work, /modules: onDesk,/);
  assert.match(work, /const placeable = \(\) => \(phone\.matches \? mounts\(\)/);
  // A press in a frame closes no menu by itself, and a page has no Settings to ask.
  assert.match(body('pickFor'), /addEventListener\('blur'/);
  assert.match(body('moduleSettings'), /pageNamed\(module\)\) \{ hostSettings\(start\)/);
});

test('a new account goes through the home’s first start, and the shell after', () => {
  assert.equal(firstRun({ chosen: false, modules: [{ mount: 'tasks', active: true }] }), true, 'every module on, but not chosen');
  assert.equal(firstRun({ chosen: true, modules: [] }), false);
  assert.equal(firstRun(null), false, 'no answer: not this question');
  assert.equal(firstRun({ modules: [] }), false, 'an answer of before `chosen`');
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const start = work.slice(work.indexOf('async function start()'));
  assert.match(start, /if \(!fromKept && firstRun\(answer\)\) \{\s*markFirstStart\(\);\s*keepSettingsAsked\(\);\s*window\.location\.replace\('\/\?modules'\);\s*return;/, 'the server’s answer only: offline or slow it opens what it kept');
  assert.ok(start.indexOf('firstRun(answer)') < start.indexOf('createWindows('), 'before any window');
  // The home, once chosen, comes back to the shell, not to a module's page on its own.
  const home = fs.readFileSync(path.join(ROOT, 'public/js/home.js'), 'utf8');
  assert.match(home, /^const SHELL = '\/';$/m);
  assert.match(home, /if \(answer\.chosen && !asked && inUse\(answer\.modules\)\) \{\s*window\.location\.replace\(SHELL\);/);
  assert.match(home, /else if \(inUse\(answer\.modules\)\) window\.location\.assign\(SHELL\);/, 'once chosen the first time too');
});

test('signing out: each window saves and sends first, the kit asks with every module’s count, and nothing goes without the server', () => {
  // Audit of 30/10: it went straight to signOut(), which deleted every module's queue
  // without a word, and without a signal stayed signed in at the server all the same.
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const leave = work.slice(work.indexOf('async function leave('), work.indexOf('/* ------------------------------- starting offline'));
  const flushes = work.slice(work.indexOf('function flushWindows()'), work.indexOf('async function leave('));
  assert.match(flushes, /win\.handle\?\.flush\?\.\(\)/, 'what each window has just done, saved and sent');
  assert.match(leave, /await flushWindows\(\);/);
  assert.match(leave, /return signOutHere\(\{\s*local,\s*ask: true,/, 'the kit counts every module’s queue, open or not, and asks');
  assert.match(leave, /before: async \(\) => \{[\s\S]{0,140}try \{ await before\?\.\(\); \} catch [\s\S]{0,60}hub\.stop\(\);\s*forgetStart\(\);/, 'the module’s clean-up, the live channel and the start kept go only once the server has heard');
  assert.ok(leave.indexOf('flushWindows()') < leave.indexOf('signOutHere('), 'saved before counting');
  const signin = fs.readFileSync(path.join(ROOT, 'server', 'suite', 'web', 'signin.js'), 'utf8');
  assert.match(signin, /export async function pendingChanges\(/, 'server/suite has the count and the question (suite-core 0.222.0)');
  // The shell tells the modules who is signed in, so none draws the copy of whoever was here before.
  assert.match(work.slice(work.indexOf('function contextOf(')), /services: \{[\s\S]{0,400}user: \(\) => user,/);
});

test('one way out: a module’s Settings signs out through the shell, and none of the four deletes the others’ queues on its own', () => {
  // Audit of 6/11: the shell's leave() ran only with no module in the window.
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.match(work, /signOut: \(options\) => leave\(options\),/, 'the registry has it, with the module’s options');
  const signin = fs.readFileSync(path.join(ROOT, 'server', 'suite', 'web', 'signin.js'), 'utf8');
  assert.match(signin, /export function signOut\(options = \{\}\)[\s\S]{0,160}leaveShell \? leaveShell\(options\) : signOutHere\(options\)/, 'the kit’s signOut goes to the shell’s');
  for (const module of ['tasks', 'notes', 'projects', 'next']) {
    const main = fs.readFileSync(path.join(ROOT, 'modules', module, 'public', 'js', 'main.js'), 'utf8');
    const start = main.indexOf('async function leave()');
    const leave = main.slice(start, main.indexOf('\n}\n', start));
    assert.match(leave, /place\.embedded/, `${module}: its own question only on its own`);
    assert.match(leave, /await signOut\(\{[\s\S]*before:/, `${module}: what it clears goes with the shell’s way out, in \`before\``);
    const signingOut = leave.indexOf('await signOut(');
    const own = leave.slice(0, signingOut);
    assert.doesNotMatch(own, /live\?\.stop\(\)|forgetCopy\(\)|forgetDrafts\(\)|clearOfflineData\(\)|forgetDevice\(\{ close: true \}\)/,
      `${module}: nothing of the device goes before the server has heard`);
  }
});

test('a window’s name: the tab asks its title() again whenever the module says it changed', () => {
  // Opened straight on a module's address, the tab read title() at mount, before the module had
  // its texts or its project ("nav.board · Cronum Work"), and never again until the route moved.
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const ctx = work.slice(work.indexOf('function contextOf('), work.indexOf('function go('));
  assert.match(ctx, /retitle\(\) \{\s*if \(windows\.layout\.focus === module && !signal\.aborted\) paintTitle\(\);/);
  assert.match(work, /function paintTitle\(\) \{[\s\S]{0,200}win\?\.handle\?\.title\?\.\(\)/);
});

/* ---------------------------------- the modules -------------------------------- */

test('a module’s Settings › About has the whole app’s version: the page registry carries the shell’s watcher and update', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const registry = /document\[Symbol\.for\('cronum\.work'\)\] = Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(work)?.[1] || '';
  // A getter: the watcher starts after the modules are imported (start()), and About asks when it opens.
  assert.match(registry, /get updates\(\) \{ return updates; \}/);
  assert.match(registry, /^\s*applyUpdate,$/m, 'the update that waits for the whole app’s worker');
  assert.match(work, /updates = watchAppVersion\(\{ app: APP, quietly: true, show: /, 'quietly, the kit’s notice only when asked, in the shell’s banners');
});

test('every module exports mount, so the shell imports its main.js without reading it first; Croc opens as a page', () => {
  // Read first as text, its main.js was a request in a row before the import, and a pattern to keep.
  for (const name of ['tasks', 'projects', 'next', 'notes']) {
    const main = path.join(ROOT, 'modules', name, 'public', 'js', 'main.js');
    if (fs.existsSync(main)) assert.match(fs.readFileSync(main, 'utf8'), /\bexport\s+(?:async\s+)?function\s+mount\s*\(/, name);
  }
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.doesNotMatch(work, /mountable\(|exportsMount/);
  assert.match(work, /if \(typeof code\.mount !== 'function'\) \{\n\s+frameWindow\(win\);/, 'one without, framed all the same');
  assert.equal(creatableOf({ links: { step: { creates: false }, note: { creates: true }, page: { creates: true } } }), 'note');
  assert.equal(creatableOf({ links: { step: { creates: false } } }), null);
  assert.equal(creatableOf(undefined), null);
});

test('the cards of a minute: what a ref is linked with, known when it is picked up, forgotten after', () => {
  let now = 0;
  const cards = createCards({ now: () => now, ttl: 60000 });
  assert.equal(cards.stale('notes:note:1'), true);
  assert.equal(cards.linked('notes:note:1'), null);
  cards.fill('notes:note:1', { links: [{ id: 3, item: { ref: 'next:step:4', title: 'Ship', state: 'open', url: '/next/#/p/2' } }, { id: 4 }] });
  assert.deepEqual([...cards.linked('notes:note:1')], ['next:step:4']);
  assert.deepEqual(cards.get('next:step:4'), { title: 'Ship', state: 'open', module: 'next', url: '/next/#/p/2' });
  cards.link('notes:note:1', 'tasks:task:9');
  assert.equal(cards.linked('notes:note:1').has('tasks:task:9'), true);
  cards.link('notes:note:1', 'tasks:task:9', false);
  assert.equal(cards.linked('notes:note:1').has('tasks:task:9'), false);
  now = 60001;
  assert.equal(cards.linked('notes:note:1'), null, 'a minute later it is asked again');
  assert.equal(cards.get('next:step:4'), null);
  assert.equal(cards.stale('notes:note:1'), true);
});

/* --------------------------------- one live channel ------------------------------ */

class FakeSource {
  static last = null;
  constructor(url, init) {
    this.url = url;
    this.init = init;
    this.readyState = 0;
    this.listeners = new Map();
    this.closed = false;
    FakeSource.last = this;
  }
  addEventListener(name, fn) { this.listeners.set(name, [...(this.listeners.get(name) || []), fn]); }
  emit(name, data, lastEventId = '') {
    for (const fn of this.listeners.get(name) || []) fn({ data: data == null ? '' : JSON.stringify(data), lastEventId });
  }
  close() { this.closed = true; this.readyState = 2; }
}

function fakeTimers() {
  const queue = new Map();
  let id = 0;
  return {
    setTimeout: (fn, ms) => { queue.set(++id, { fn, ms }); return id; },
    clearTimeout: (n) => queue.delete(n),
    run() { for (const [n, { fn }] of [...queue]) { queue.delete(n); fn(); } },
    waits: () => [...queue.values()].map((q) => q.ms),
  };
}

test('one live channel: each module’s notices to its own subscribers, grouped, with connectLive’s handlers', () => {
  const timers = fakeTimers();
  const hub = createLiveHub({ liveSource, EventSource: FakeSource, timers });
  const got = { notes: [], next: [], states: [], resync: [], account: [] };
  const notes = hub.subscribe('notes', {
    onChange: (events) => got.notes.push(events),
    onResync: () => got.resync.push('notes'),
    onAccount: () => got.account.push('notes'),
    onState: (s) => got.states.push(s),
  });
  hub.subscribe('next', { onChange: (events) => got.next.push(events), onResync: () => got.resync.push('next') }, { events: ['links'] });
  const source = FakeSource.last;
  assert.equal(source.url, '/api/events?all');
  assert.deepEqual(source.init, { withCredentials: true });
  assert.deepEqual(got.states, ['connecting']);
  source.emit('hello', null);
  assert.equal(hub.state, 'open');
  source.emit('message', { module: 'notes', event: 'change', data: { id: 1 } }, '7');
  source.emit('message', { module: 'notes', event: 'change', data: { id: 2 } });
  source.emit('message', { module: 'next', event: 'change', data: { id: 3 } });
  source.emit('message', { module: 'next', event: 'tick', data: {} });   // not one it listens to
  source.emit('message', { module: 'next', event: 'links', data: { ref: 'x' } });
  assert.deepEqual(got.notes, [], 'grouped: nothing yet');
  timers.run();
  assert.deepEqual(got.notes, [[{ event: 'change', id: '7', data: { id: 1 } }, { event: 'change', id: null, data: { id: 2 } }]]);
  assert.deepEqual(got.next, [[{ event: 'change', id: null, data: { id: 3 } }, { event: 'links', id: null, data: { ref: 'x' } }]]);
  source.emit('message', { module: 'notes', event: 'resync' });
  source.emit('message', { module: 'notes', event: 'account' });
  assert.deepEqual(got.resync, ['notes']);
  assert.deepEqual(got.account, ['notes']);
  // A cut, then hello again: everything shown may have missed something.
  source.readyState = 0;
  for (const fn of source.listeners.get('error')) fn();
  assert.equal(hub.state, 'connecting');
  source.emit('hello', null);
  assert.deepEqual(got.resync, ['notes', 'notes', 'next']);
  // Closed for good: opened again after a wait.
  source.readyState = 2;
  for (const fn of source.listeners.get('error')) fn();
  assert.equal(hub.state, 'closed');
  assert.equal(source.closed, true);
  assert.deepEqual(timers.waits(), [2000]);
  timers.run();
  assert.notEqual(FakeSource.last, source, 'a new channel');
  // A subscriber that stops hears nothing more.
  notes.stop();
  FakeSource.last.emit('message', { module: 'notes', event: 'change', data: {} });
  timers.run();
  assert.equal(got.notes.length, 1);
  let seen = null;
  const unwatch = hub.watch((s) => { seen = s; });
  assert.equal(seen, 'connecting');
  unwatch();
  hub.stop();
  assert.equal(FakeSource.last.closed, true);
});

test('one live channel: the shell hears the account changed once, whichever module’s channel says it', () => {
  const timers = fakeTimers();
  const hub = createLiveHub({ liveSource, EventSource: FakeSource, timers });
  let heard = 0;
  const stop = hub.onAccount(() => { heard += 1; });
  hub.subscribe('notes', {});
  const source = FakeSource.last;
  source.emit('hello', null);
  for (const module of ['tasks', 'projects', 'next', 'notes']) source.emit('message', { module, event: 'account', data: { user_id: 1 } });
  assert.equal(heard, 0, 'grouped: nothing yet');
  timers.run();
  assert.equal(heard, 1, 'once for the four modules’ channels');
  source.emit('account', null);
  timers.run();
  assert.equal(heard, 2, 'the channel’s own word too');
  stop();
  source.emit('message', { module: 'notes', event: 'account' });
  timers.run();
  assert.equal(heard, 2, 'stopped');
  hub.stop();
});

test('one live channel: back after a cut with what it missed, nobody reloads; reopened, it says where it was', () => {
  const timers = fakeTimers();
  const hub = createLiveHub({ liveSource, EventSource: FakeSource, timers });
  const resync = [];
  const changes = [];
  const sub = hub.subscribe('notes', { onChange: (events) => changes.push(...events), onResync: () => resync.push('notes') });
  hub.subscribe('next', { onResync: () => resync.push('next') });
  const hello = (source, data, id) => source.emit('message', { module: null, event: 'hello', data }, id);
  const cut = (source, readyState = 0) => { source.readyState = readyState; for (const fn of source.listeners.get('error')) fn(); };
  let source = FakeSource.last;
  hello(source, { user_id: 7 }, 'notes=a.1,next=a.1');
  source.emit('message', { module: 'notes', event: 'change', data: { id: 1 } }, 'notes=a.2,next=a.1');
  // The browser comes back by itself: the server replays what was missed, then says so.
  cut(source);
  source.emit('message', { module: 'notes', event: 'change', data: { id: 2 } }, 'notes=a.3,next=a.1');
  hello(source, { user_id: 7, replayed: true }, 'notes=a.3,next=a.1');
  timers.run();
  assert.deepEqual(resync, [], 'a replayed cut reloads nothing');
  assert.deepEqual(changes.map((e) => e.data.id), [1, 2], 'what was missed arrives as notices');
  // An older server says nothing of it: everything is read again, as before.
  cut(source);
  hello(source, { user_id: 7 }, 'notes=a.3,next=a.1');
  assert.deepEqual(resync, ['notes', 'next']);
  // Someone else's channel (another account in the tab) is never taken as a replay.
  resync.length = 0;
  cut(source);
  hello(source, { user_id: 8, replayed: true }, 'notes=a.3,next=a.1');
  assert.deepEqual(resync, ['notes', 'next']);
  // A module's own channel names its hello: the same rule.
  resync.length = 0;
  cut(source);
  source.emit('hello', { user_id: 8, replayed: true });
  assert.deepEqual(resync, []);
  // Closed for good: the new channel says where it was.
  cut(source, 2);
  timers.run();
  source = FakeSource.last;
  assert.equal(source.url, `/api/events?all&last=${encodeURIComponent('notes=a.3,next=a.1')}`);
  hello(source, { user_id: 8, replayed: true }, 'notes=a.3,next=a.1');
  assert.deepEqual(resync, [], 'reopened with its place: nothing to reload');
  // Asked to reconnect (Retry, signing in again): from scratch, everything read again.
  sub.reconnect();
  source = FakeSource.last;
  assert.equal(source.url, '/api/events?all');
  hello(source, { user_id: 8 }, 'notes=b.0,next=b.0');
  assert.deepEqual(resync, ['notes', 'next']);
  hub.stop();
});

test('one live channel: without EventSource the modules work the same, with no live changes', () => {
  const hub = createLiveHub({ liveSource, EventSource: undefined, timers: fakeTimers() });
  const states = [];
  const sub = hub.subscribe('notes', { onState: (s) => states.push(s) });
  assert.equal(sub.state, 'closed');
  assert.deepEqual(states, ['closed']);
  sub.stop();
});

test('one live channel: a module put away hears none of its notices, then one resync; the background hears them all', () => {
  const timers = fakeTimers();
  const hub = createLiveHub({ liveSource, EventSource: FakeSource, timers });
  const got = { own: [], ownResync: 0, copy: [], copyResync: 0, states: [], account: 0, notes: [] };
  hub.subscribe('tasks', {
    onChange: (events) => got.own.push(events.map((e) => e.data.id)),
    onResync: () => { got.ownResync += 1; },
    onAccount: () => { got.account += 1; },
    onState: (s) => got.states.push(s),
  });
  hub.subscribe('tasks', {
    onChange: (events) => got.copy.push(events.map((e) => e.data.id)),
    onResync: () => { got.copyResync += 1; },
  }, { background: true });
  hub.subscribe('notes', { onChange: (events) => got.notes.push(events.length) });
  const source = FakeSource.last;
  source.emit('hello', null);
  // A notice waiting to be handed over when the window goes away: read once it is back.
  source.emit('message', { module: 'tasks', event: 'change', data: { id: 1 } });
  hub.hold('tasks', true);
  timers.run();
  assert.deepEqual(got.own, [], 'put away before its group was handed over');
  assert.deepEqual(got.copy, [[1]], 'the copy, at once');
  source.emit('message', { module: 'tasks', event: 'change', data: { id: 2 } });
  source.emit('message', { module: 'tasks', event: 'change', data: { id: 3 } });
  source.emit('message', { module: 'tasks', event: 'resync' });
  source.emit('message', { module: 'tasks', event: 'account' });
  source.emit('message', { module: 'notes', event: 'change', data: { id: 4 } });
  timers.run();
  assert.deepEqual(got.own, [], 'nothing of its own while it is away');
  assert.equal(got.ownResync, 0);
  assert.deepEqual(got.copy, [[1], [2, 3]]);
  assert.equal(got.copyResync, 1);
  assert.equal(got.account, 1, 'its account it still hears');
  assert.deepEqual(got.notes, [1], 'another module, as always');
  // A cut without a replay, while it is away: the same one resync.
  source.readyState = 0;
  for (const fn of source.listeners.get('error')) fn();
  source.emit('hello', null);
  assert.equal(got.ownResync, 0);
  assert.equal(got.copyResync, 2);
  assert.ok(got.states.includes('connecting'), 'its state it still hears');
  hub.hold('tasks', false);
  assert.equal(got.ownResync, 1, 'back: one resync for all it missed');
  hub.hold('tasks', false);
  assert.equal(got.ownResync, 1, 'once');
  // Away with nothing missed: back, nothing.
  hub.hold('tasks', true);
  hub.hold('tasks', false);
  assert.equal(got.ownResync, 1);
  // Back: its notices as they come.
  source.emit('message', { module: 'tasks', event: 'change', data: { id: 5 } });
  timers.run();
  assert.deepEqual(got.own, [[5]]);
  hub.stop();
});

test('the shell puts a hidden window’s live notices on hold, and lets them go after its resume', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const onPause = work.slice(work.indexOf('onPause: (module, paused, how) => {'), work.indexOf('onShow: (module) => {'));
  assert.match(onPause, /if \(how\?\.hidden\) \{[\s\S]*if \(paused\) hub\.hold\(module, true\);\s*\}/, 'only when hidden, not while resized');
  assert.match(onPause, /else handle\?\.resume\?\.\(why\);\s*if \(how\?\.hidden && !paused\) hub\.hold\(module, false\);/, 'after its resume: the resync finds it awake');
  // Told why both ways: resized or carried only (`{ resizing: true }`), Tasks reads nothing again.
  assert.match(onPause, /const why = how && typeof how === 'object' \? how : \{ resizing: true \};\n\s+if \(paused\) handle\?\.pause\?\.\(why\);/);
  const fresh = fs.readFileSync(path.join(SHELL_DIR, 'fresh.js'), 'utf8');
  assert.match(fresh, /hub\.subscribe\(mount, \{[\s\S]*?\}, \{ background: true \}\)/, 'fresh.js hears everything all along');
});

test('the shell’s page asks for every module work.js imports at once, and only those', () => {
  const html = fs.readFileSync(path.join(SHELL_DIR, 'index.html'), 'utf8');
  const preloaded = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]);
  // The static imports, as the browser follows them: /w/ is the shell, /suite/ the kit at the root.
  const fileOf = (url) => (url.startsWith('/w/') ? path.join(SHELL_DIR, url.slice(3)) : path.join(ROOT, 'server/suite/web', url.slice('/suite/'.length)));
  const graph = new Set();
  const walk = (url) => {
    if (graph.has(url)) return;
    graph.add(url);
    const source = fs.readFileSync(fileOf(url), 'utf8');
    for (const m of source.matchAll(/^\s*(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?['"]([^'"]+)['"]/gm)) {
      walk(new URL(m[1], `https://work.test${url}`).pathname);
    }
  };
  walk('/w/work.js');
  graph.delete('/w/work.js');
  assert.ok(graph.size > 10, 'the kit and the shell’s parts');
  assert.deepEqual([...preloaded].sort(), [...graph].sort(), 'index.html’s modulepreload list is work.js’s static imports');
  assert.equal(new Set(preloaded).size, preloaded.length, 'each once');
  assert.ok(preloaded.every((href) => !href.includes('?')), 'the files’ own addresses, no new ?v=');
});

test('the worker is registered once the windows in sight are drawn and the page is idle, not on load', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.doesNotMatch(work, /addEventListener\('load', \(\) => \{ registerWorker\(\); \}\)/);
  assert.match(work, /drawnAtStart = Promise\.race\(\[\s*Promise\.allSettled\(visibleOf\(layout\)\.map\(\(module\) => wins\.get\(module\)\?\.mounting\)\),/);
  assert.match(work, /drawnAtStart\.then\(workerSoon\);/);
  const soon = work.slice(work.indexOf('function workerSoon('), work.indexOf('\n}\n', work.indexOf('function workerSoon(')));
  assert.match(soon, /const go = \(\) => idle\(\(\) => \{ registerWorker\(\); \}\);/);
  assert.match(soon, /if \(document\.readyState === 'complete'\) go\(\);\s*else window\.addEventListener\('load', go, \{ once: true \}\);/);
  // Waiting for a sign-in, or a start that failed: nothing else loads, so at once.
  assert.match(work, /signIn: async \(\) => \{ workerSoon\(\); await speaking; return signIn\(/);
  assert.match(work, /start\(\)\.catch\(\(err\) => \{\s*console\.error\(err\);\s*workerSoon\(\);/);
  // The copies of the others wait for the same first draw.
  assert.match(work, /fresh\.afterStart\(\{ drawn: drawnAtStart \}\);/);
});

test('starting offline: what a start with a signal keeps, and only that, read back the same', () => {
  const user = {
    id: 7, username: 'ana', display_name: 'Ana', email: 'ana@example.test', role: 'user', theme: 'dark',
    prefs: { lang: 'es' }, totp: 'never-kept',
  };
  const answer = { host: { name: 'Cronum Work' }, modules: [{ mount: 'tasks', active: true }, { mount: 'next', active: false }] };
  const record = startRecord(user, answer);
  assert.deepEqual(Object.keys(record.user), ['id', 'username', 'display_name', 'email', 'role', 'theme'], 'what the rail shows, nothing more');
  assert.deepEqual(record.modules, answer);
  assert.deepEqual(readStartRecord(JSON.stringify(record)), record);

  assert.equal(startRecord(null, answer), null, 'nobody signed in');
  assert.equal(startRecord(user, null), null, 'no modules');
  assert.equal(readStartRecord(null), null);
  assert.equal(readStartRecord('{broken'), null);
  assert.equal(readStartRecord(JSON.stringify({ user: { id: 7 }, modules: {} })), null, 'another shape');
});

/* ------------------------------ a weak signal ---------------------------- */

class NoSignal extends Error {}
class Expired extends Error {}
const isOffline = (err) => err instanceof NoSignal;
const isExpired = (err) => err instanceof Expired;
const settle = () => new Promise((resolve) => setImmediate(resolve));
const never = () => new Promise(() => {});

/** A question answered when the test says. */
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

/** Timers on a clock of their own: `advance(ms)` runs what falls due, in order, with the promises after each. */
function clock() {
  let now = 0;
  let id = 0;
  const due = new Map();
  return {
    now: () => now,
    setTimeout: (fn, ms = 0) => { due.set(++id, { fn, at: now + ms }); return id; },
    clearTimeout: (n) => { due.delete(n); },
    waits: () => [...due.values()].map((d) => d.at - now).sort((a, b) => a - b),
    async advance(ms) {
      const until = now + ms;
      for (;;) {
        await settle();
        const [next] = [...due.entries()].sort((a, b) => a[1].at - b[1].at);
        if (!next || next[1].at > until) break;
        due.delete(next[0]);
        now = next[1].at;
        next[1].fn();
      }
      now = until;
      await settle();
    },
  };
}

const KEPT = Object.freeze({
  user: { id: 7, username: 'ana', display_name: 'Ana', email: 'ana@example.test', role: 'user', theme: 'dark' },
  modules: { host: {}, modules: [{ mount: 'tasks', active: true }, { mount: 'notes', active: true }] },
});
const SERVER = { host: {}, chosen: true, modules: [{ mount: 'tasks', active: true }] };

/** startWith on a fake server: what each question was asked with, and the start once it has one. */
function starting({ kept = KEPT, me, modules = () => Promise.resolve({ status: 200, answer: SERVER }), signIn = async () => ({ id: 9 }), timers = clock() } = {}) {
  const asked = { me: [], modules: [], forgot: 0, signedIn: 0 };
  const run = {
    timers,
    asked,
    started: null,
    failed: null,
  };
  startWith({
    kept, timers, now: timers.now, isOffline, isExpired,
    me: (options) => { asked.me.push(options); return me(options); },
    modules: (patience) => { asked.modules.push(patience); return modules(patience); },
    signIn: () => { asked.signedIn += 1; return signIn(); },
    forget: () => { asked.forgot += 1; },
  }).then((started) => { run.started = started; }, (err) => { run.failed = err; });
  return run;
}

test('a weak signal with a start kept: it draws what was kept within START_PATIENCE_MS, and the question goes on', async () => {
  // Audit of 6/11: /api/auth/me hung, and the page stayed blank until the browser gave up.
  assert.ok(START_PATIENCE_MS <= 3000 && START_PATIENCE_MS < CHECK_PATIENCE_MS, 'a few seconds, under the modules’ own 8 s');
  const me = deferred();
  const run = starting({ me: () => me.promise });
  await run.timers.advance(START_PATIENCE_MS - 1);
  assert.equal(run.started, null, 'the server still has its time');
  await run.timers.advance(1);
  assert.ok(run.started, 'drawn at START_PATIENCE_MS');
  assert.deepEqual(run.started.user, KEPT.user);
  assert.equal(run.started.answer, KEPT.modules);
  assert.equal(run.started.fromKept, true);
  assert.equal(run.started.checked, false, 'the server hasn’t said who is signed in');
  assert.equal(run.started.later.me, me.promise, 'its question goes on, to be heard behind the windows');
  assert.deepEqual(run.asked.me, [{ patience: CHECK_PATIENCE_MS }], 'which gives up on its own after a while');
  assert.deepEqual(run.asked.modules, [], 'the modules are the kept ones');
  assert.equal(run.asked.signedIn + run.asked.forgot, 0);

  // No signal at all: at once, as before.
  const offline = starting({ me: () => Promise.reject(new NoSignal()) });
  await offline.timers.advance(0);
  assert.equal(offline.started.checked, false);
  assert.equal(offline.started.later.me, null, 'nothing on its way: asked again later');
  assert.equal(offline.started.answer, KEPT.modules);
});

test('a weak signal: the person known in time, their modules slow, both share the few seconds', async () => {
  const modules = deferred();
  const timers = clock();
  const run = starting({
    timers,
    me: () => new Promise((resolve) => { timers.setTimeout(() => resolve({ user: { ...KEPT.user, prefs: { lang: 'es' } } }), 2000); }),
    modules: () => modules.promise,
  });
  await run.timers.advance(2000);
  assert.equal(run.started, null);
  assert.deepEqual(run.asked.modules, [CHECK_PATIENCE_MS], 'given up on after the modules’ patience');
  await run.timers.advance(START_PATIENCE_MS - 2000);
  assert.ok(run.started, 'drawn three seconds after the start asked, not five');
  assert.equal(run.started.checked, true, 'the server said who it is');
  assert.deepEqual(run.started.user.prefs, { lang: 'es' }, 'the whole of them');
  assert.equal(run.started.fromKept, true);
  assert.equal(run.started.answer, KEPT.modules);
  assert.equal(run.started.later.modules, modules.promise, 'heard when it comes');

  // Someone else signed in: nothing of the kept start is theirs, so it waits for their modules.
  const other = deferred();
  const them = starting({ me: async () => ({ user: { id: 8 } }), modules: () => other.promise });
  await them.timers.advance(60_000);
  assert.equal(them.started, null, 'as long as it takes');
  assert.deepEqual(them.asked.modules, [null], 'with no limit');
  other.resolve({ status: 200, answer: SERVER });
  await them.timers.advance(0);
  assert.equal(them.started.answer, SERVER);
  assert.equal(them.started.fromKept, false);
  assert.deepEqual(them.started.user, { id: 8 });

  // In time, both: the server's start, as with a good signal.
  const good = starting({ me: async () => ({ user: KEPT.user }) });
  await good.timers.advance(0);
  assert.equal(good.started.answer, SERVER);
  assert.equal(good.started.fromKept, false);
  assert.equal(good.started.checked, true);
});

test('a weak signal with nothing kept: there is nothing to draw, so it waits for the server as before', async () => {
  const me = deferred();
  const run = starting({ kept: null, me: () => me.promise });
  await run.timers.advance(10 * 60_000);
  assert.equal(run.started, null, 'still waiting');
  assert.equal(run.failed, null);
  assert.deepEqual(run.asked.me, [undefined], 'with no patience of its own');
  assert.deepEqual(run.timers.waits(), [], 'and no clock running');
  me.resolve({ user: { id: 7 } });
  await run.timers.advance(0);
  assert.deepEqual(run.asked.modules, [null]);
  assert.equal(run.started.answer, SERVER);
  assert.equal(run.started.checked, true);

  // No signal and nothing kept: the error, as before.
  const offline = starting({ kept: null, me: () => Promise.reject(new NoSignal()) });
  await offline.timers.advance(0);
  assert.ok(offline.failed instanceof NoSignal);
});

test('nobody signed in (a 401, or `user: null`): what was kept is forgotten, and the sign-in', async () => {
  for (const me of [() => Promise.reject(new Expired()), async () => ({ user: null })]) {
    const run = starting({ me, signIn: async () => ({ id: 7 }), modules: () => never() });
    await run.timers.advance(60_000);
    assert.equal(run.asked.forgot, 1, 'the session ended: the start kept goes with it');
    assert.equal(run.asked.signedIn, 1);
    // Forgotten: whoever signs in waits for their own modules, even the same person.
    assert.deepEqual(run.asked.modules, [null]);
    assert.equal(run.started, null);
  }
});

test('the server heard behind the windows: the same person, nobody, someone else; no answer, asked again', async () => {
  const timers = clock();
  const answers = [];
  // The start's own question: a 401 when it comes.
  const late = deferred();
  checkLater({ asking: late.promise, ask: () => never(), onAnswer: (user) => answers.push(user), isExpired, timers });
  late.reject(new Expired());
  await timers.advance(0);
  assert.deepEqual(answers, [null], 'a 401: nobody (work.js: the page starts again, to the sign-in)');

  answers.length = 0;
  checkLater({ asking: Promise.resolve({ user: null }), ask: () => never(), onAnswer: (user) => answers.push(user), isExpired, timers });
  await timers.advance(0);
  assert.deepEqual(answers, [null], '`user: null`, how the server says a session ended: the same');

  answers.length = 0;
  checkLater({ asking: Promise.resolve({ user: { id: 7, prefs: {} } }), ask: () => never(), onAnswer: (user) => answers.push(user), isExpired, timers });
  await timers.advance(0);
  assert.deepEqual(answers, [{ id: 7, prefs: {} }]);

  // No answer: asked again, a wait that doubles up to a minute; at once when asked to (the signal back).
  answers.length = 0;
  const asks = [];
  let reply = () => Promise.reject(new NoSignal());
  const check = checkLater({
    asking: Promise.reject(new NoSignal()),
    ask: () => { asks.push(timers.now()); return reply(); },
    onAnswer: (user) => answers.push(user),
    isExpired,
    timers,
  });
  await timers.advance(0);
  assert.deepEqual(timers.waits(), [RETRY_FIRST_MS]);
  await timers.advance(RETRY_FIRST_MS);
  assert.deepEqual(asks, [RETRY_FIRST_MS]);
  assert.deepEqual(timers.waits(), [RETRY_FIRST_MS * 2]);
  await timers.advance(10 * 60_000);
  const gaps = asks.slice(1).map((at, i) => at - asks[i]);
  assert.deepEqual(gaps.slice(0, 3), [RETRY_FIRST_MS * 2, RETRY_FIRST_MS * 4, RETRY_FIRST_MS * 8], 'twice as long each time');
  assert.ok(gaps.every((gap) => gap <= RETRY_MAX_MS));
  assert.equal(gaps.at(-1), RETRY_MAX_MS, 'never more than a minute apart');
  const before = asks.length;
  check.now();
  await timers.advance(0);
  assert.equal(asks.length, before + 1, 'the signal back: asked at once');
  // One question at a time: a hanging one isn't asked twice.
  const hanging = deferred();
  reply = () => hanging.promise;
  check.now();
  check.now();
  await timers.advance(0);
  assert.equal(asks.length, before + 2);
  assert.deepEqual(timers.waits(), [], 'no other try while it is on its way');
  hanging.resolve({ user: { id: 8 } });
  await timers.advance(0);
  assert.deepEqual(answers, [{ id: 8 }], 'someone else, told as such (work.js: the page starts again)');
  check.now();
  await timers.advance(0);
  assert.equal(asks.length, before + 2, 'answered once, then nothing more');
  assert.equal(check.done, true);

  // A 5xx or a 429 is no answer either: asked again, never taken for a session that ended.
  answers.length = 0;
  const busy = checkLater({ asking: Promise.reject(Object.assign(new Error('busy'), { status: 503 })), ask: () => never(), onAnswer: (user) => answers.push(user), isExpired, timers });
  await timers.advance(0);
  assert.deepEqual(answers, []);
  busy.stop();
  assert.deepEqual(timers.waits(), [], 'stopped: nothing left running');
});

test('a question in time, or not: its answer, null once the time is up, its failure thrown', async () => {
  const timers = clock();
  let got = 'none';
  inTime(Promise.resolve(5), 100, timers).then((v) => { got = v; });
  await timers.advance(0);
  assert.deepEqual(got, { value: 5 });
  assert.deepEqual(timers.waits(), [], 'its clock goes with it');
  got = 'none';
  inTime(never(), 100, timers).then((v) => { got = v; });
  await timers.advance(100);
  assert.equal(got, null);
  await assert.rejects(inTime(Promise.reject(new NoSignal()), 100, timers), NoSignal);
  got = 'none';
  inTime(Promise.resolve(1), null, timers).then((v) => { got = v; });
  await timers.advance(0);
  assert.deepEqual(got, { value: 1 }, 'no limit: as long as it takes');
});

test('the server in trouble: a 5xx with a start kept draws what was kept; with nothing kept, a way to try again', async () => {
  const run = starting({ me: async () => ({ user: KEPT.user }), modules: async () => ({ status: 502, answer: null }) });
  await run.timers.advance(0);
  assert.equal(run.started.fromKept, true);
  assert.equal(run.started.answer, KEPT.modules);
  const none = starting({ kept: null, me: async () => ({ user: KEPT.user }), modules: async () => ({ status: 502, answer: null }) });
  await none.timers.advance(0);
  assert.equal(none.started.answer, null, 'nothing to draw from');

  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  assert.match(work, /isOffline: \(err\) => err instanceof Offline \|\| err\?\.status >= 500,/);
  assert.match(work, /kit\.shared\.retry'\), onClick: \(\) => window\.location\.reload\(\)/);
});

test('printing a note: the page gives way to it, as only the page can', () => {
  const css = fs.readFileSync(path.join(SHELL_DIR, 'shell.css'), 'utf8');
  const print = css.slice(css.indexOf('@media print'));
  assert.match(print, /body:has\(> \.print-note\) > :not\(\.print-note\) \{ display: none !important; \}/);
  assert.match(print, /body:has\(> \.print-note\) \{ height: auto; overflow: visible; \}/);
});

test('in work.js: the start’s questions through starting.js, the check heard behind the windows, and nothing left as if offline', () => {
  const work = fs.readFileSync(path.join(SHELL_DIR, 'work.js'), 'utf8');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  const start = body('start');
  assert.match(start, /const kept = keptStart\(\);\s*const early = askModulesEarly\(kept\);/);
  assert.match(start, /const started = await startWith\(\{\s*kept,\s*me: \(options\) => api\.get\('\/api\/auth\/me', options\),/);
  // The language, the person and the modules asked at once, not one after another.
  assert.match(start, /const speaking = loadLanguage\(savedLanguage\(\)\);/);
  assert.match(start, /modules: \(patience\) => early\.take\(patience\) \?\? hostModules\(\{/);
  // Then the person's own language, before any module starts in the shell's.
  assert.match(start, /await speaking;[\s\S]*await followLanguage\(user\);[\s\S]*windows = createWindows\(/);
  const early = body('askModulesEarly');
  assert.match(early, /if \(taken \|\| \(kept && !patience\)\) return null;/, 'for someone else than the start kept: asked anew');
  assert.match(early, /got\?\.status === 401 \? hostModules\(\{ fresh: true \}\) : got/, 'asked before a sign-in: asked again after it');
  assert.match(start, /fetch: \(url, init\) => fetch\(url, \{ \.\.\.init, signal: AbortSignal\.timeout\(patience\) \}\)/, 'the modules’ question gives up too');
  assert.match(start, /forget: forgetStart,/);
  assert.doesNotMatch(start, /let offline|offline = true/, 'no start left offline for good');
  // The check: started when the server hasn't said, asked again when the signal is back.
  assert.match(start, /if \(started\.checked\) keepFresh\(\);\s*else \{/);
  assert.match(start, /checking = checkLater\(\{\s*asking: started\.later\.me,\s*ask: \(\) => api\.get\('\/api\/auth\/me', \{ patience: CHECK_PATIENCE_MS \}\),\s*onAnswer: afterCheck,/);
  assert.match(start, /window\.addEventListener\('online', \(\) => checking\?\.now\(\)\);/);
  assert.match(start, /hub\.watch\(\(state\) => \{ if \(state === 'open'\) checking\?\.now\(\); \}\);/);
  assert.match(start, /if \(started\.later\.modules\) refreshModules\(\{ asking: started\.later\.modules, asStart: true \}\);/);
  assert.ok(start.indexOf('createWindows(') < start.indexOf('checkLater('), 'once the windows are drawn');
  // Its answer: the same person carries on, whole; nobody or someone else starts the page again.
  const after = body('afterCheck');
  assert.match(after, /if \(person\?\.id != null && person\.id === user\?\.id\) \{\s*user = person;/);
  assert.match(after, /keepFresh\(\);\s*refreshModules\(\{ asStart: true \}\);/, 'their copies kept up to date, their modules caught up');
  assert.match(after, /forgetStart\(\);\s*if \(!person\) await flushWindows\(\);\s*window\.location\.reload\(\);/, 'the next start waits for the server: the sign-in, or theirs');
  assert.doesNotMatch(after, /signOut|clearDeviceCopies|leave\(/, 'nothing deleted: each queue waits for its person');
  // Back in sight, the account changed, Settings › Modules: before the server says who it is, that first.
  assert.match(body('refreshModules'), /if \(checking\) \{\s*checking\.now\(\);\s*return;\s*\}/);
  assert.match(body('refreshModules'), /takeModules\(answer, \{ asStart, look \}\);/);
  assert.match(body('takeModules'), /if \(asStart\) keepStart\(user, answer\);\s*if \(look && answer\.look\) applyLook\(answer\.look\);/);
  assert.match(work, /async function refreshModules\(\{ asking = null, asStart = false, look = asStart \} = \{\}\)/, 'the start’s answer paints its look');
  assert.match(work, /function takeModules\(answer, \{ asStart = false, look = asStart \} = \{\}\)/);
  // Settings › Modules without a signal: the modules as they are now come with its event, and the
  // rail follows them at once, the next start without a signal too; the host is asked after.
  assert.match(start, /document\.addEventListener\('kit-modules', \(ev\) => \{\s*const given = ev\.detail\?\.answer;\s*if \(Array\.isArray\(given\?\.modules\) && given\.modules\.some\(\(m\) => m\.active\)\) \{\s*if \(user\) keepStart\(user, given\);\s*takeModules\(given\);\s*\}\s*refreshModules\(\);\s*\}\);/);
  // The copies of the modules not on screen, for whoever the server says is signed in.
  assert.match(body('keepFresh'), /fresh = keepCopiesFresh\(\{[\s\S]*fresh\.follow\(\);\s*fresh\.afterStart\(\{ drawn: drawnAtStart \}\);/);
});

/* ------------------------- the founder's offer, on starting ----------------------- */

test('whenCalm: after a first pause, as soon as the page is free, and never if it stays taken', async () => {
  const waits = [];
  const timers = { setTimeout: (fn, ms) => { waits.push(ms); fn(); } };
  let taken = 2;
  assert.equal(await whenCalm(() => taken-- > 0, { timers, pause: 100, every: 10, tries: 5 }), true);
  assert.deepEqual(waits, [100, 10, 10], 'looks again while something is on the screen');
  waits.length = 0;
  assert.equal(await whenCalm(() => false, { timers, pause: 100, every: 10, tries: 5 }), true);
  assert.deepEqual(waits, [100], 'the windows get their moment, even with nothing on the screen');
  waits.length = 0;
  assert.equal(await whenCalm(() => true, { timers, pause: 100, every: 10, tries: 3 }), false, 'that start goes without it');
  assert.deepEqual(waits, [100, 10, 10, 10]);
});

test('the founder’s offer comes from the shell alone, once a start, and not over what someone came for', () => {
  const shell = fs.readFileSync(path.join(ROOT, 'shell', 'work.js'), 'utf8');
  assert.equal(shell.match(/offerFounderWhenCalm\(\)/g).length, 2, 'defined, and called once, at the end of the start');
  assert.match(shell, /if \(started\.checked && !fromKept && answer\.founder_offer && !OPENING && !BILLING_BACK && !firstStart && !settingsAsked\) offerFounderWhenCalm\(\);/,
    'only on the server’s word: not without a signal, a notice tapped, back from the checkout, a first start, or Settings asked for');
  assert.match(shell, /markFirstStart\(\);\s*keepSettingsAsked\(\);\s*window\.location\.replace\('\/\?modules'\);/, 'the first start, told to the next page');
  assert.match(shell, /querySelector\('dialog\[open\]'\)/, 'not over another dialog');
  for (const module of MOUNTS) {
    const code = fs.readFileSync(path.join(ROOT, 'modules', module, 'public', 'js', 'main.js'), 'utf8');
    assert.doesNotMatch(code, /offerFounder/, `no module has it: ${module}`);
  }
});

test('a link opens a section of Settings (/?settings=plan), also after a new account’s first start', () => {
  const shell = fs.readFileSync(path.join(ROOT, 'shell', 'work.js'), 'utf8');
  const start = shell.slice(shell.indexOf('async function start()'));
  const body = (name) => shell.slice(shell.indexOf(`function ${name}(`), shell.indexOf('\n}\n', shell.indexOf(`function ${name}(`)));
  assert.match(shell, /const SETTINGS_ASKED = new URLSearchParams\(window\.location\.search\)\.get\('settings'\)/,
    'read when the page loads, before the windows write their address over it');
  assert.equal(start.match(/keepSettingsAsked\(\);\s*window\.location\.replace\('\/\?modules'\);/g).length, 2,
    'kept in the tab on both ways to the home’s first start');
  assert.match(start, /const settingsAsked = SETTINGS_ASKED \|\| keptSettings;/);
  assert.match(start, /if \(BILLING_BACK\) settingsAt\('plan'\);\s*else if \(settingsAsked\) settingsAt\(settingsAsked\)\.then\(\(\) => \(settingsAsked === 'plan' \? plansInSight\(\) : null\)\);/,
    'back from the checkout, Plan, where the plan arriving shows; a link to Plan comes to buy: the plans on offer in sight');
  // Back from the checkout at the root or with its module ("/?open=/tasks/&billing=done"): either is a return.
  assert.match(shell, /const BILLING_BACK = \['done', 'canceled'\]\.includes\(new URLSearchParams\(window\.location\.search\)\.get\('billing'\)\);/);
  assert.ok(start.indexOf("settingsAt('plan');") > start.indexOf('windows.set(layout)'), 'over the windows, once drawn');
  // The plans on offer as suite-core paints them: its class, still there.
  assert.match(body('plansInSight'), /\.kit-plan__offer'\)\?\.closest\('section'\)/);
  assert.match(fs.readFileSync(path.join(ROOT, 'server', 'suite', 'web', 'plan.js'), 'utf8'), /class: 'kit-list kit-plan__offer'/);
  assert.match(start, /billingReturn\(\{ open: \(\) => settingsAt\('plan'\) \}\)/, 'its "See plan" too');
  assert.ok(start.indexOf('settingsAt(settingsAsked)') > start.indexOf('windows.set(layout)'), 'over the windows, once drawn');
  assert.ok(start.indexOf('settingsAt(settingsAsked)') > start.indexOf('updates = watchAppVersion('), 'with the updates Settings shows');
  // The account's Settings alone (hostSettings) have no host's sections: Plan is in a module's.
  assert.match(body('settingsAt'), /find\(\(name\) => byMount\.has\(name\)\)/, 'a module’s window, not a page’s');
  assert.match(body('settingsAt'), /await wins\.get\(module\)\?\.mounting;\s*moduleSettings\(module, start\);/, 'once it is mounted');
  assert.match(body('takeSettingsAsked'), /sessionStorage\.removeItem\(SETTINGS_ASKED_KEY\)/, 'once: a reload doesn’t open it again');
});

test('dropped on a link that was there already: «Already linked», with no Undo that would take the old one away', () => {
  const agent = fs.readFileSync(path.join(SHELL_DIR, 'links-agent.js'), 'utf8');
  // The server's word, whichever suite-core says it: `existed: true`, or 200 for an existing pair.
  assert.match(agent, /existed: made\.existed === true \|\| said\?\.existed === true \|\| answered\?\.status === 200/);
  assert.match(agent, /const \{ link, existed \} = await linkOnce\(from, to\);[\s\S]*?if \(existed\) \{\s*toast\(t\('shell\.links\.already'\)\);\s*return;\s*\}\s*toast\(t\('shell\.links\.linked'/);
  assert.doesNotMatch(agent, /link_exists/, 'no error of that name exists');
});

test('dropped on a window’s head: what is created takes the carried card’s whole title, not the drag’s short one', () => {
  const agent = fs.readFileSync(path.join(SHELL_DIR, 'links-agent.js'), 'utf8');
  assert.match(agent, /await createLinked\(from, \{ module, type \}\);/);
  assert.doesNotMatch(agent, /data: \{ title: titleOf/);
});
