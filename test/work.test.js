/**
 * Cronum Work running: its server started as an install starts it, with every
 * module checked out, used over real HTTP. The suite's conformance checks at
 * the root, and in each module its page, manifest, service worker, kit, texts
 * and API, behind one sign-in and on one database.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { checkConformance } from '../server/suite/tools/conformance.js';
import { chooseModules } from '../server/modules.js';
import product from '../server/work.config.js';
import { freePort, startApp, client, rpc, mcp, fakeServer } from '../server/suite/tools/test-kit.mjs';
import { ID as PAY_ID, SECRET as PAY_SECRET, delivery } from '../server/suite/test/fake-provider.js';
import { PRICES } from './fake-billing.js';
import { earlyAccessOf } from '../server/early-access.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SERVER = path.join(ROOT, 'server', 'index.js');
const PASSWORD = 'work-test-password';
const { modules: MOUNTED } = chooseModules('', new URL('../', import.meta.url));
/** The whole apps: Croc is only a page and its progress, with no manifest, worker, catalog or tools of its own. */
const APPS = MOUNTED.filter(({ mount }) => mount !== 'croc');

/**
 * Cronum Work on a temporary DATA_DIR and a port of its own (the suite's test kit). Stopped after
 * the test: the kit waits until the process is gone (Windows keeps the database open until then).
 */
async function startWork(t, env = {}) {
  const app = await startApp(SERVER, { prefix: 'work-test-', env: { ADMIN_USER: 'admin', ADMIN_PASSWORD: PASSWORD, MODULES: '', ...env } });
  t.after(app.stop);
  if (app.down) throw new Error(`Cronum Work did not start: ${app.down}\n${app.log}`);
  return { base: app.base, dir: app.dataDir, log: () => app.log };
}

test('Cronum Work starts with its modules and passes the suite’s conformance checks', async (t) => {
  assert.ok(MOUNTED.length >= 1, 'at least one module checked out');
  const { base, dir, log } = await startWork(t);
  const results = await checkConformance({ baseUrl: base, username: 'admin', password: PASSWORD });
  const failed = results.filter((r) => !r.ok).map((r) => `${r.name}: ${r.detail}`);
  assert.deepEqual(failed, []);

  // The app's start is the shell, at / (server/shell.js): what goes on the home screen is Work, one
  // app at the root. The home that signs in and asks which modules to use is at /?modules, as
  // Settings links it (public/js/home.js).
  const start = await fetch(base, { redirect: 'manual' });
  assert.equal(start.status, 200);
  const shellPage = await start.text();
  assert.match(shellPage, /<script type="module" src="\/w\/work\.js"><\/script>/);
  assert.match(shellPage, /<link rel="manifest" href="\/manifest\.webmanifest">/);
  assert.match(shellPage, /name="apple-mobile-web-app-title" content="Work"/);
  const home = await fetch(`${base}/?modules`, { redirect: 'manual' });
  assert.equal(home.status, 200);
  const page = await home.text();
  assert.match(page, /<script type="module" src="js\/home\.js"><\/script>/);
  for (const file of ['js/home.js', 'css/home.css', 'suite/signin.js', 'i18n/es.json']) {
    assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
  }
  const catalog = await (await fetch(`${base}/i18n/es.json`)).json();
  assert.equal(catalog['home.title'], '¿Qué quieres usar?', 'Work’s texts over the suite’s');
  assert.equal(catalog.Free, 'Gratis', 'the free plan by the name the site’s pricing gives it');
  for (const { mount } of MOUNTED) assert.ok(catalog[`home.modules.${mount}`], `a line for ${mount}`);
  const listed = await (await fetch(`${base}/api/modules`)).json();
  assert.deepEqual(listed.modules.map((m) => m.mount), MOUNTED.map((m) => m.mount));
  // What each can link with the others (suite-core links.js): every module brings its cards, but Croc, which has nothing to link.
  for (const m of listed.modules.filter((x) => x.mount !== 'croc')) assert.ok(Object.keys(m.links || {}).length, `${m.mount} has things to link`);
  assert.equal(listed.host.name, 'Cronum Work');
  assert.equal(listed.host.icon, '/icons/favicon.svg?v=2');
  // Work's own icon, not the studio's ring: the SVG and the PNGs the page declares.
  const icon = await fetch(`${base}/icons/favicon.svg?v=2`);
  assert.equal(icon.status, 200);
  assert.match(icon.headers.get('content-type'), /image\/svg\+xml/);
  assert.match(await icon.text(), /aria-label="Cronum Work"/);
  for (const png of ['favicon-32.png', 'favicon.png', 'apple-touch-180.png']) {
    const res = await fetch(`${base}/icons/${png}?v=2`);
    assert.equal(res.status, 200, png);
    assert.match(res.headers.get('content-type'), /image\/png/, png);
  }
  assert.match(page, /name="theme-color" content="#2438B8"/, 'the light theme colour is Work’s');
  // Added to the home screen from there (an iPhone keeps the address it was added at), it is Work too.
  assert.match(page, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(page, /name="apple-mobile-web-app-title" content="Work"/);
  const manifestRes = await fetch(`${base}/manifest.webmanifest`);
  assert.equal(manifestRes.status, 200);
  assert.match(manifestRes.headers.get('content-type'), /application\/manifest\+json/);
  const appManifest = await manifestRes.json();
  assert.equal(appManifest.name, 'Cronum Work');
  assert.equal(appManifest.start_url, '/');
  assert.equal(appManifest.scope, '/');
  for (const { src, type } of appManifest.icons) {
    const res = await fetch(`${base}${src}`);
    assert.equal(res.status, 200, src);
    assert.equal(res.headers.get('content-type').split(';')[0], type, src);
  }
  // The icon's shortcuts: a note in the Inbox, and a task in My Day, in the default list (Tasks
  // reads ?add), in their windows in Work (`/?open=`): to the module's page they opened it alone,
  // with no rail and no way back; their pages and icons answer.
  assert.deepEqual(appManifest.shortcuts.map((s) => [s.name, s.url]),
    [['New note', `/?open=${encodeURIComponent('/notes/#/new')}`], ['New task', `/?open=${encodeURIComponent('/tasks/?view=today&add=1')}`]]);
  const { openedBy, placeOf } = await import('../shell/places.js');
  assert.deepEqual(appManifest.shortcuts.map((s) => placeOf(openedBy(s.url), ['tasks', 'notes'])),
    [{ module: 'notes', route: '#/new' }, { module: 'tasks', route: '?view=today&add=1' }], 'what the shell opens of them');
  // Opened again with Work open, the window already open takes the launch (work.js launchQueue).
  assert.deepEqual(appManifest.launch_handler, { client_mode: ['focus-existing', 'auto'] });
  assert.equal(appManifest.background_color, '#FAF8F4', 'the shell’s cream, not a blue splash before it');
  for (const shortcut of appManifest.shortcuts) {
    assert.equal((await fetch(`${base}${shortcut.url}`)).status, 200, shortcut.url);
    for (const { src, type } of shortcut.icons) {
      const res = await fetch(`${base}${src}`);
      assert.equal(res.status, 200, src);
      assert.equal(res.headers.get('content-type').split(';')[0], type, src);
    }
  }

  // The old split view's address (public/split/) still answers, framed by nobody: it opens the
  // shell (public/js/split.js), and the modules' rail offers it no more. Only Work's own pages may
  // frame the modules: a window of the shell opens one in a frame when it can't mount it.
  assert.equal(listed.host.split, undefined);
  const split = await fetch(`${base}/split/`);
  assert.equal(split.status, 200);
  assert.equal(split.headers.get('x-frame-options'), 'DENY');
  assert.match(await split.text(), /<script type="module" src="\.\.\/js\/split\.js"><\/script>/);
  for (const file of ['js/split.js', 'js/split-layout.js']) {
    assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
  }
  for (const { mount } of MOUNTED) {
    const res = await fetch(`${base}/${mount}/`);
    assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN', mount);
    assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'self'/, mount);
  }
  // The calendar (public/calendar/): by day, what has a date in every module, framed by Work's
  // own pages alone (the shell opens it in a window of its own).
  const calendar = await fetch(`${base}/calendar/`);
  assert.equal(calendar.status, 200);
  assert.equal(calendar.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.match(calendar.headers.get('content-security-policy'), /frame-ancestors 'self'/);
  assert.match(await calendar.text(), /<script type="module" src="\.\.\/js\/calendar\.js"><\/script>/);
  for (const file of ['js/calendar.js', 'js/calendar-layout.js', 'js/calendar-card.js', 'css/calendar.css']) {
    assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
  }
  // Done ticked in an item's card celebrates as in the modules: the suite's, the person's one choice.
  const card = await (await fetch(`${base}/js/calendar-card.js`)).text();
  assert.match(card, /import \{ celebrate \} from '\.\.\/suite\/celebrate\.js';/);
  assert.match(card, /if \(done\) celebrate\(check\);/);
  // A day of a task that repeats: only this one or this and the following, asked first, through Tasks' repeat-day.
  assert.match(card, /'tasks:repeat': \{/);
  assert.match(card, /\/repeat-day`/);
  assert.match(card, /const scope = await askScope\('whichSave'\);/);
  assert.match(card, /if \(scope === 'this'\) body = \{ \.\.\.body, repeat_scope: 'this' \};/);
  assert.equal((await fetch(`${base}/suite/celebrate.js`)).status, 200, 'the suite’s celebration');
  for (const lang of ['en', 'es', 'de', 'fr', 'it']) {
    const texts = lang === 'es' ? catalog : await (await fetch(`${base}/i18n/${lang}.json`)).json();
    assert.ok(texts['calendar.title'] && texts['calendar.empty.week'] && texts['calendar.card.open']?.includes('{name}'), `the calendar’s texts in ${lang}`);
    assert.ok(['which', 'whichSave', 'whichDate', 'whichDelete', 'this', 'following'].every((k) => texts[`calendar.card.repeat.${k}`]),
      `the question of a task that repeats in ${lang}`);
  }
  // The day (public/today/): what to do today in every module, and what was done; framed by Work's
  // own pages alone, as the calendar.
  const day = await fetch(`${base}/today/`);
  assert.equal(day.status, 200);
  assert.equal(day.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.match(day.headers.get('content-security-policy'), /frame-ancestors 'self'/);
  assert.match(await day.text(), /<script type="module" src="\.\.\/js\/today\.js"><\/script>/);
  for (const file of ['js/today.js', 'js/today-layout.js', 'css/today.css']) {
    assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
  }
  for (const lang of ['en', 'es', 'de', 'fr', 'it']) {
    const texts = lang === 'es' ? catalog : await (await fetch(`${base}/i18n/${lang}.json`)).json();
    assert.ok(texts['today.title'] && texts['today.view.done'] && texts['today.count.logged']?.other?.includes('{name}'), `the day’s texts in ${lang}`);
  }
  for (const png of ['apple-touch-152.png', 'apple-touch-167.png']) {
    assert.equal((await fetch(`${base}/icons/${png}?v=2`)).status, 200, png);
  }
  assert.doesNotMatch(page, /\?v=1"/, 'no icon URL left on the old version');
  assert.match(await (await fetch(`${base}/admin`)).text(), /data-app="work"/);

  // One sign-in at the root reaches every module.
  const { cookie } = await signedIn(base, 'admin', PASSWORD);
  for (const { mount } of APPS) {
    const page = await fetch(`${base}/${mount}/`);
    assert.equal(page.status, 200, mount);
    const manifest = await (await fetch(`${base}/${mount}/manifest.webmanifest`)).json();
    assert.ok(manifest.start_url.startsWith(`/${mount}/`) && manifest.scope === `/${mount}/`, `${mount}: ${JSON.stringify(manifest)}`);
    for (const file of ['sw.js', 'suite/sw-core.js', 'suite/base.js', 'i18n/en.json', 'js/app-version.js']) {
      assert.equal((await fetch(`${base}/${mount}/${file}`)).status, 200, `/${mount}/${file}`);
    }
    const me = await fetch(`${base}/${mount}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal((await me.json()).user?.username, 'admin', `${mount}: signed in`);
  }

  // A new account starts on the light theme, and in the suite's own look until it chooses Clean.
  assert.equal((await (await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } })).json()).user.theme, 'light');
  assert.equal((await (await fetch(`${base}/api/modules`, { headers: { Cookie: cookie } })).json()).look, 'cronum');
  const clean = await fetch(`${base}/api/me/look`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: base }, body: JSON.stringify({ look: 'clean' }),
  });
  assert.equal((await clean.json()).look, 'clean');
  assert.equal((await (await fetch(`${base}/api/modules`, { headers: { Cookie: cookie } })).json()).look, 'clean', 'kept');
  assert.equal((await fetch(`${base}/suite/fonts/inter-latin.woff2`)).status, 200, 'Inter is Work’s own');

  // One MCP for all of them, at the root: each module's tools with its name, instructions under 2048.
  const token = (await (await fetch(`${base}/api/me/tokens`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: base }, body: JSON.stringify({ name: 'Claude' }),
  })).json()).token;
  let rpcId = 0;
  const assistant = async (method, params = {}) => (await rpc(base, token, method, params, { id: ++rpcId })).json.result;
  const init = await assistant('initialize', { protocolVersion: '2025-06-18' });
  assert.equal(init.serverInfo.name, 'work');
  assert.ok(init.instructions.length <= 2048, `${init.instructions.length} characters`);
  // Always under 2048, since the host leaves out a whole module's part when it doesn't fit: each
  // module's own part is there (the host's line names every module anyway), and the host's log
  // says it left none out.
  const tools = (await assistant('tools/list')).tools.map((tool) => tool.name);
  const [, ...parts] = init.instructions.split(/\n\s*\n/);
  for (const { mount } of APPS) {
    assert.ok(tools.some((name) => name.startsWith(`${mount}_`)), `${mount}'s tools`);
    assert.ok(parts.some((part) => new RegExp(`(?<![\\w-])${mount}_[a-z_]+`).test(part)), `${mount}'s brief is in the instructions and names its tools`);
  }
  assert.doesNotMatch(log(), /instructions[^\n]*left out/i, 'no module left out of the instructions');
  for (const tool of (await assistant('tools/list')).tools) assert.ok(tool.description.length <= 2048, tool.name);
  if (tools.includes('next_list_projects')) {
    assert.match((await assistant('tools/call', { name: 'next_list_projects', arguments: {} })).content[0].text, /project/i);
  }

  // What every conversation pays for (mcp-options.js): every tool is listed, with no door (the
  // directories reject a tool that runs whatever it is told to); the list under budget.
  const announced = (await assistant('tools/list')).tools;
  const size = JSON.stringify(announced).length;
  if (mounted('tasks', 'projects', 'next', 'notes')) {
    // 54 770 characters on 2026-10-26 with 20 tools behind a door (72 027 with every tool listed); 55 300 on
    // 2026-11-12 with the door and Tasks' `repeat`. With every tool listed and no door (0.101.0) about 67 300:
    // a new tool, or a longer text, is a decision. 68 666 on 2026-11-14 with suite-core 0.277.1: the 28
    // tools that only read say every hint (destructiveHint, idempotentHint), as OpenAI's plugin portal
    // asks of every tool. 69 007 with Tasks 1.161.0, Notes 0.105.0, Next 0.90.0
    // and Projects 0.118.0 (what can't be undone says so).
    assert.ok(size <= 69_500, `tools/list takes ${size} characters`);
  }
  assert.ok(!tools.includes('work_more_tools') && !tools.includes('work_use_tool'), 'no door: every tool stands on its own');
  if (mounted('tasks')) assert.ok(tools.includes('tasks_add_subtasks'), 'the tools used now and then are in the list too');
  if (mounted('next')) {
    assert.doesNotMatch(JSON.stringify(announced.filter((tool) => tool.name.startsWith('next_'))), /(?<![\w-])list_projects(?![\w-])/, 'Next names its tools with its prefix');
  }
  // No switch for it in Settings › Your AI.
  const asAdmin = await signedIn(base, 'admin', PASSWORD);
  assert.equal((await asAdmin('GET', '/api/modules')).data.ai_tools, undefined);
  // The kit pasted into the Claude and ChatGPT directories says what the code has.
  if (mounted('tasks', 'projects', 'next', 'notes')) assertListingSays(announced);

  // One database: the host's, with each module's migrations under its own scope.
  assert.deepEqual(fs.readdirSync(dir).filter((f) => f.endsWith('.db')), ['work.db']);
  const db = new DatabaseSync(path.join(dir, 'work.db'));
  const scopes = db.prepare('SELECT DISTINCT scope FROM schema_migrations').all().map((r) => r.scope);
  db.close();
  for (const { mount } of MOUNTED) {
    const id = (await (await fetch(`${base}/${mount}/api/auth/config`)).json()).app.id;
    assert.ok(scopes.includes(id), `${mount} (${id}) in ${scopes}`);
  }
});

/**
 * Signs in at the root; → the kit's client with that session (JSON both ways), its `.cookie` for
 * a fetch of one's own.
 */
async function signedIn(base, username, password) {
  const as = client(base, { cookieName: 'work_sid', headers: { Origin: base } });
  assert.equal((await as('POST', '/api/auth/login', { username, password })).status, 200, `${username} signs in`);
  assert.match(as.cookie, /^work_sid=./, `${username} has a session`);
  return as;
}

const mounted = (...names) => names.every((name) => MOUNTED.some((m) => m.mount === name));

/**
 * docs/directory-listing.md, the kit pasted into the Claude and ChatGPT directories, against
 * tools/list: each tool in the row of its hints and the ones that reach outside, with each row's
 * count in brackets. A tool added, renamed or hinted otherwise in a module fails here until the
 * page says so too.
 */
function assertListingSays(all) {
  const page = fs.readFileSync(path.join(ROOT, 'docs', 'directory-listing.md'), 'utf8').replace(/\r\n/g, '\n');
  const namesIn = (text) => [...text.matchAll(/`((?:tasks|projects|next|notes|work)_[a-z_]+)`/g)].map((m) => m[1]).sort();
  const rows = new Map();
  for (const [, label, count, rest] of page.matchAll(/^\| ([^|]+?) \((\d+)\) \|(.*)\|$/gm)) {
    rows.set(label, { count: Number(count), names: namesIn(rest) });
  }
  const says = (label, names) => {
    const row = rows.get(label);
    assert.ok(row, `docs/directory-listing.md has a row "${label}"`);
    assert.deepEqual(row.names, [...names].sort(), `docs/directory-listing.md, "${label}": what tools/list says`);
    assert.equal(row.count, row.names.length, `docs/directory-listing.md, "${label}": its count`);
  };
  const kindOf = ({ annotations: a = {} }) => (a.readOnlyHint ? 'Read only'
    : a.destructiveHint ? 'Destructive' : a.idempotentHint ? 'Sets a state or field' : 'Adds');
  for (const kind of ['Read only', 'Adds', 'Sets a state or field', 'Destructive']) {
    says(kind, all.filter((tool) => kindOf(tool) === kind).map((tool) => tool.name));
  }
  const outside = page.match(/^\(`openWorldHint: true`\): (.*)$/m);
  assert.ok(outside, 'docs/directory-listing.md names the tools that reach outside');
  assert.deepEqual(namesIn(outside[1]), all.filter((tool) => tool.annotations?.openWorldHint === true).map((tool) => tool.name).sort(),
    'docs/directory-listing.md, openWorldHint: what tools/list says');
}

test('one service worker for Work and every module: what it keeps answers, one version for the whole app', async (t) => {
  const { base } = await startWork(t);
  const sw = await fetch(`${base}/sw.js`);
  assert.equal(sw.status, 200);
  let options = null;
  // The worker as a browser runs it: suite-core's sw-core.js, here only what it is given.
  new Function('importScripts', 'suiteWorker', await sw.text())(() => {}, (given) => { options = given; });
  assert.deepEqual(options.modules, MOUNTED.map((m) => `/${m.mount}/`));
  assert.equal(options.push.title, 'Cronum Work');
  assert.equal(options.push.url, '/');
  // Work's badge on its notices, for Android's status bar, kept and answered.
  assert.equal(options.push.badge, '/icons/badge-96.png');
  const badge = await fetch(`${base}/icons/badge-96.png`);
  assert.equal(badge.status, 200);
  assert.equal(badge.headers.get('content-type').split(';')[0], 'image/png');
  for (const { mount } of APPS) {
    assert.ok(options.shell.includes(`/${mount}/js/main.js`), `${mount}'s shell, read from its own sw.js`);
  }
  assert.ok(['/split/', '/js/split.js', '/js/split-layout.js'].every((file) => options.shell.includes(file)), 'the old split view’s address, which opens the shell');
  assert.ok(['/calendar/', '/js/calendar.js', '/js/calendar-layout.js', '/js/calendar-card.js', '/css/calendar.css'].every((file) => options.shell.includes(file)), 'the calendar');
  assert.ok(['/today/', '/js/today.js', '/js/today-layout.js', '/css/today.css'].every((file) => options.shell.includes(file)), 'the day');
  // Every file it keeps answers: one missing would be missing offline.
  const missing = [];
  for (const file of [...options.shell, ...options.optional]) {
    if ((await fetch(`${base}${file}`, { redirect: 'manual' })).status !== 200) missing.push(file);
  }
  assert.deepEqual(missing, []);

  const version = await (await fetch(`${base}/version`)).json();
  assert.equal(version.name, 'Cronum Work');
  assert.equal(version.app, JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version);
  assert.deepEqual(Object.keys(version.modules), MOUNTED.map((m) => m.mount));
  assert.equal(options.version, `work-${version.version}`);
  assert.match(await (await fetch(`${base}/js/app-version.js`)).text(), new RegExp(`APP_VERSION = '${version.version}'`));
  for (const { mount } of MOUNTED) {
    const config = await (await fetch(`${base}/${mount}/api/auth/config`)).json();
    assert.equal(config.app.host.worker, '/sw.js', `${mount} retires its own worker for Work's`);
  }
});

test('links across modules: a step of Next sent to Tasks, completed together when it is logged', async (t) => {
  if (!mounted('next', 'tasks')) return t.skip('needs Next and Tasks checked out');
  const { base } = await startWork(t);
  const as = await signedIn(base, 'admin', PASSWORD);
  const project = (await as('POST', '/next/api/projects', { name: 'Work', next: 'Send the plan to Ana' })).data;
  const step = project.branches.find((b) => b.is_main).tip;
  const list = (await as('POST', '/tasks/api/lists', { name: 'Follow-ups' })).data;

  // "Add to Tasks" from the step, in the list chosen, completed together.
  const sent = await as('POST', '/api/links/new', {
    from: `next:step:${step.id}`, module: 'tasks', type: 'task', together: true, data: { place: String(list.id) },
  });
  assert.equal(sent.status, 201, JSON.stringify(sent.data));
  const card = sent.data.link.item;
  const taskId = Number(card.ref.split(':')[2]);
  assert.deepEqual([card.title, card.state, card.url], ['Send the plan to Ana', 'open', `/tasks/?list=${list.id}&task=${taskId}`]);
  const back = (await as('GET', `/api/links?ref=tasks:task:${taskId}`)).data.links;
  assert.deepEqual(back.map((l) => [l.item.ref, l.item.where, l.item.url]),
    [[`next:step:${step.id}`, 'Work', `/next/#/p/${project.id}/s/${step.id}`]], 'Tasks sees the step it came from');

  // Logging the step in Next completes the task in Tasks; the link shows both done.
  await as('POST', `/next/api/projects/${project.id}/entries`, { done: 'Sent', next: 'Wait for her answer' });
  assert.equal((await as('GET', `/tasks/api/tasks/${taskId}`)).data.done, true);
  assert.equal((await as('GET', `/api/links?ref=tasks:task:${taskId}`)).data.links[0].item.state, 'done');

  // The same from an assistant, through the one MCP.
  const token = (await as('POST', '/api/me/tokens', { name: 'Claude' })).data.token;
  const assistant = mcp(base, token);
  const call = async (name, args) => (await assistant(name, args)).text;
  const next = (await as('GET', `/next/api/projects/${project.id}`)).data.branches.find((b) => b.is_main).tip;
  assert.match(await call('work_link_item', {
    from: { module: 'next', type: 'step', id: String(next.id) }, create: { module: 'tasks', type: 'task', title: 'Remind Ana', place: String(list.id) },
  }), /^Linked: Tasks task tasks:task:\d+: "Remind Ana" \(open\) in Follow-ups/);
  assert.match(await call('work_linked_items', { item: { module: 'next', type: 'step', id: String(next.id) } }), /"Remind Ana"/);
});

/*
 * The payment provider in the tests: suite-core's stand-in (BILLING_PROVIDER=fakepay), registered
 * in Work's server before it starts by test/fake-billing.js (`node --import`, as the hosted Cronum
 * Work registers its own), with its secret, its webhooks signed here and its API at a local address:
 * a port nobody listens on, or a stand-in that answers. Nothing here reaches a real provider. What
 * is only Paddle's (its product ids, its signatures, its prices against custom_data) is tested where
 * Paddle is wired in.
 */
const FAKE_BILLING = new URL('./fake-billing.js', import.meta.url).href;
const withFakePay = async (apiBase = null) => ({
  PLANS: 'cronum-work', BILLING_PROVIDER: PAY_ID, FAKEPAY_SECRET: PAY_SECRET,
  FAKEPAY_API_BASE: apiBase ?? `http://127.0.0.1:${await freePort()}`,
  NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import=${FAKE_BILLING}`].filter(Boolean).join(' '),
});

/**
 * A stand-in for the provider's API that keeps what it is asked (`requests`, the test kit's
 * fakeServer) and answers a checkout with its payment link, anything else with the subscription asked about.
 */
async function fakePay() {
  const fake = await fakeServer((req, res, { url, json }) => {
    if (req.method === 'POST' && url.pathname === '/checkouts') {
      return json(200, { data: { url: `${fake.url}/pay/chk_test_${fake.requests.length}` } });
    }
    return json(200, { data: { id: url.pathname.split('/')[2] ?? null } });
  });
  return fake;
}

/** The provider's event that someone subscribed to one product, signed, at the one notification destination. → the outcomes. */
async function providerNotifies(base, { id, product, subject, customer, app }) {
  const at = Date.now();
  const { body, headers } = delivery([{
    id: `evt_${id}`, type: 'subscription', occurredAt: new Date(at).toISOString(), subject, customer, ref: `sub_${id}`,
    product, status: 'active', periodEnd: new Date(at + 30 * 86400000).toISOString(),
    // What the sale's checkout said of the app that sold it; a sale from before it said so has none.
    ...(app ? { app } : {}),
  }], PAY_SECRET);
  const res = await fetch(`${base}/api/billing/webhook`, { method: 'POST', headers, body });
  assert.equal(res.status, 200, `${id}: the provider is told it arrived, whatever it was`);
  return (await res.json()).outcomes;
}

test('payments: one notification destination, one plan for every module', async (t) => {
  if (!mounted('next', 'tasks')) return t.skip('needs Next and Tasks checked out');
  const { base } = await startWork(t, await withFakePay());
  const admin = await signedIn(base, 'admin', PASSWORD);
  const ana = (await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', display_name: 'Ana' })).data.user
    ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === 'ana');
  const as = await signedIn(base, 'ana', 'ana-password-12');
  const planIn = async (mount) => (await as('GET', `/${mount}/api/me/entitlements`)).data.plan.id;
  assert.deepEqual([await planIn('tasks'), await planIn('next')], ['free', 'free']);
  assert.equal((await as('GET', '/api/billing/products')).status, 200, 'what can be bought, at the root');

  // The provider tells the one destination that Ana subscribed to Pro, wherever she bought it.
  assert.deepEqual(await providerNotifies(base, {
    id: 'work_1', product: 'pro-monthly', subject: { type: 'user', id: ana.id }, customer: 'cus_test_work_1', app: 'work',
  }), ['granted']);
  assert.deepEqual([await planIn('tasks'), await planIn('next')], ['pro', 'pro'], 'Pro in every module at once');
  assert.equal((await as('GET', '/api/me/entitlements')).data.features['mcp.calls_per_week'], 2000, 'and the host’s calls of the week');
});

test('origins: a payment is noted with what was charged, for /admin › an account › Origin; a refund marks it', async (t) => {
  const { base } = await startWork(t, await withFakePay());
  const admin = await signedIn(base, 'admin', PASSWORD);
  const ana = (await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', display_name: 'Ana' })).data.user
    ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === 'ana');
  // An account the admin made came from nowhere a link could say.
  assert.deepEqual((await admin('GET', `/api/admin/users/${ana.id}/origin`)).data,
    { origin: null, one: { kind: 'none', origin: '' }, marks: [], payments: [] });

  const notify = async (events) => {
    const { body, headers } = delivery(events, PAY_SECRET);
    const res = await fetch(`${base}/api/billing/webhook`, { method: 'POST', headers, body });
    assert.equal(res.status, 200);
    return (await res.json()).outcomes;
  };
  const at = new Date().toISOString();
  const subject = { type: 'user', id: ana.id };
  // As the hosted provider sends a first yearly payment at the founder's price: the subscription, then what was charged.
  assert.deepEqual(await notify([
    { id: 'evt_sub', type: 'subscription', occurredAt: at, subject, customer: 'cus_test_ana', ref: 'sub_test_ana', product: 'pro-yearly', status: 'active',
      periodEnd: new Date(Date.now() + 365 * 86400000).toISOString(), app: 'work' },
    { id: 'evt_pay:payment', type: 'payment', occurredAt: at, subject, customer: 'cus_test_ana', ref: 'txn_test_1', subscription: 'sub_test_ana',
      product: 'pro-yearly', first: true, discount: null, amount: 1900, currency: 'EUR', app: 'work' },
  ]), ['granted', 'paid']);
  const seen = (await admin('GET', `/api/admin/users/${ana.id}/origin`)).data.payments;
  assert.deepEqual(seen.map((p) => [p.provider, p.product, p.plan, p.amount, p.currency, p.first, p.estimated, p.refunded_at]),
    [['fakepay', 'pro-yearly', 'pro', 1900, 'EUR', true, false, null]]);
  // Told twice, noted once.
  await notify([{ id: 'evt_pay:payment', type: 'payment', occurredAt: at, subject, ref: 'txn_test_1', subscription: 'sub_test_ana', product: 'pro-yearly', first: true, amount: 1900, currency: 'EUR', app: 'work' }]);
  assert.equal((await admin('GET', `/api/admin/users/${ana.id}/origin`)).data.payments.length, 1);
  // The admin's alone.
  const as = await signedIn(base, 'ana', 'ana-password-12');
  assert.equal((await as('GET', `/api/admin/users/${ana.id}/origin`)).status, 403);
});

test('origins: what someone makes in a module and Free’s limit they run into there count in /admin › Origins, with the website’s visits', async (t) => {
  if (!mounted('tasks')) return t.skip('needs Tasks checked out');
  const TOKEN = `visits-${'x'.repeat(24)}`;
  const { base } = await startWork(t, { PLANS: 'cronum-work', ORIGIN_VISITS_TOKEN: TOKEN });
  const admin = await signedIn(base, 'admin', PASSWORD);
  const ana = (await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', display_name: 'Ana' })).data.user
    ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === 'ana');
  const as = await signedIn(base, 'ana', 'ana-password-12');
  const marks = async () => (await admin('GET', `/api/admin/users/${ana.id}/origin`)).data.marks.map((m) => m.mark).sort();
  assert.equal((await admin('GET', '/api/auth/config')).data.app.modules.origins, true, 'the admin’s panel has the tab');
  assert.deepEqual(await marks(), [], 'the lists Tasks gives a newcomer are nothing she made');

  // Lists until Free has no room for more: the first is the first thing she made, the refusal is the limit met.
  let lists = (await as('GET', '/tasks/api/lists')).data;
  lists = Array.isArray(lists) ? lists : lists.lists || [];
  let made = 0;
  let refused = null;
  for (let i = lists.length; i < 25 && !refused; i++) {
    const res = await as('POST', '/tasks/api/lists', { name: `List ${i}` });
    if (res.status === 201) made += 1;
    else refused = res;
  }
  assert.ok(made >= 1, 'she made some');
  assert.deepEqual([refused.status, refused.data.error, refused.data.feature, refused.data.limit], [402, 'plan_limit', 'lists.max', 20]);
  await new Promise((resolve) => { setTimeout(resolve, 50); });
  assert.deepEqual(await marks(), ['limit:lists.max', 'made']);

  // The website tells of its visits with the secret both have; nobody else can.
  const visit = (body, token) => fetch(`${base}/api/origins/visits`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body),
  });
  assert.equal((await visit({ src: 'reddit-mcp' })).status, 401);
  assert.equal((await visit({ src: 'reddit-mcp', via: 'reddit.com' }, TOKEN)).status, 204);
  assert.equal((await visit({ src: 'reddit-mcp' }, TOKEN)).status, 204);

  // Someone who only ever uses their assistant: the first call through Work's one /mcp is noted at the
  // root, where the week's calls are counted, so they count as having done something too.
  const bea = (await admin('POST', '/api/admin/users', { username: 'bea', password: 'bea-password-12', display_name: 'Bea' })).data.user
    ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === 'bea');
  const asBea = await signedIn(base, 'bea', 'bea-password-12');
  const marksOfBea = async () => (await admin('GET', `/api/admin/users/${bea.id}/origin`)).data.marks.map((m) => m.mark);
  const assistant = mcp(base, (await asBea('POST', '/api/me/tokens', { name: 'Claude' })).data.token);
  assert.deepEqual(await marksOfBea(), [], 'a token made is nothing done yet');
  assert.match((await assistant('tasks_list_lists', {})).text, /\S/);
  assert.deepEqual(await marksOfBea(), ['mcp']);
  await assistant('tasks_list_lists', {});
  assert.deepEqual(await marksOfBea(), ['mcp'], 'once');

  const figures = (await admin('GET', '/api/admin/origins?weeks=4')).data;
  const unknown = figures.rows.find((row) => row.kind === 'none');
  assert.deepEqual([unknown.signups, unknown.activated, unknown.limited, unknown.paying], [3, 2, 1, 0], 'the admin, Ana and Bea, all made by hand');
  assert.equal(figures.rows.find((row) => row.origin === 'reddit-mcp').visits, 2);
  const csv = await (await fetch(`${base}/api/admin/origins/export?weeks=4`, { headers: { Cookie: admin.cookie } })).text();
  assert.match(csv, /^week,kind,origin,visits,signups,activated,limited,paying,payments\r\n/);
  assert.match(csv, /,link,reddit-mcp,2,0,0,0,0,0\r\n/);
  assert.equal((await as('GET', '/api/admin/origins')).status, 403);
});

/*
 * The hosted Cronum Work starts with its private payment providers registered from outside the
 * repository: `NODE_OPTIONS=--import /app/server/cloud/register.js` and BILLING_PROVIDER=paddle.
 * test/fixtures/cloud-register.js stands in for it, registering a provider named
 * `paddle` the way that one does, so a suite-core that stops taking it is seen here (and in
 * image.yml, in the image) before a deploy that wouldn't start.
 */
test('payments: Work starts with a provider registered as the hosted one’s is, and sells through it', async (t) => {
  const register = new URL('./fixtures/cloud-register.js', import.meta.url).href;
  const { base, log } = await startWork(t, {
    PLANS: 'cronum-work', BILLING_PROVIDER: 'paddle',
    NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import=${register}`].filter(Boolean).join(' '),
  });
  assert.equal((await fetch(`${base}/health`)).status, 200);
  const admin = await signedIn(base, 'admin', PASSWORD);
  const { status, data } = await admin('GET', '/api/billing/products');
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(data.provider, 'paddle');
  assert.deepEqual(data.products.map((p) => p.key ?? p.id).sort(), ['pro-monthly', 'pro-yearly'], JSON.stringify(data.products));
  assert.doesNotMatch(log(), /\[billing\].*(error|warning)|BILLING_PROVIDER/i, 'nothing said of its payments');
});

test('payments: another product’s sales are kept out, and Work’s own, new or from before, still give Pro', async (t) => {
  if (!mounted('next', 'tasks')) return t.skip('needs Next and Tasks checked out');
  const { base, dir } = await startWork(t, await withFakePay());
  const admin = await signedIn(base, 'admin', PASSWORD);
  const people = {};
  for (const name of ['ana', 'ben', 'cleo', 'dan', 'eva']) {
    const password = `${name}-password-12`;
    const user = (await admin('POST', '/api/admin/users', { username: name, password, display_name: name })).data.user
      ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === name);
    const as = await signedIn(base, name, password);
    const plans = async () => [
      (await as('GET', '/api/me/entitlements')).data.plan.id,
      (await as('GET', '/tasks/api/me/entitlements')).data.plan.id,
      (await as('GET', '/next/api/me/entitlements')).data.plan.id,
    ];
    people[name] = { subject: { type: 'user', id: user.id }, plans };
    assert.deepEqual(await plans(), ['free', 'free', 'free'], name);
  }

  // Another app's sale, of a product Work doesn't sell: kept out before anything about who paid.
  assert.deepEqual(await providerNotifies(base, {
    id: 'other_ana', product: 'other-pro-monthly', subject: people.ana.subject, customer: 'cus_test_other_ana',
  }), ['foreign']);
  // Another app's checkout names its app: out even with this catalog's product key (that app's own "pro-monthly").
  assert.deepEqual(await providerNotifies(base, {
    id: 'other_ben', product: 'pro-monthly', subject: people.ben.subject, customer: 'cus_test_other_ben', app: 'other',
  }), ['foreign']);
  // Work's own sale, as its checkout makes it now; the yearly one too.
  assert.deepEqual(await providerNotifies(base, {
    id: 'work_cleo', product: 'pro-monthly', subject: people.cleo.subject, customer: 'cus_test_work_cleo', app: 'work',
  }), ['granted']);
  assert.deepEqual(await providerNotifies(base, {
    id: 'work_dan', product: 'pro-yearly', subject: people.dan.subject, customer: 'cus_test_work_dan', app: 'work',
  }), ['granted']);
  // Work's sale from before its checkout said which app sold it: judged by its product.
  assert.deepEqual(await providerNotifies(base, {
    id: 'work_eva', product: 'pro-monthly', subject: people.eva.subject, customer: 'cus_test_work_eva',
  }), ['granted']);

  assert.deepEqual(await people.ana.plans(), ['free', 'free', 'free'], 'another app’s sale gives nothing in Work');
  assert.deepEqual(await people.ben.plans(), ['free', 'free', 'free'], 'nor does one that names another app');
  for (const name of ['cleo', 'dan', 'eva']) assert.deepEqual(await people[name].plans(), ['pro', 'pro', 'pro'], name);

  // Of another product's sale only the event is kept: no customer linked, no subscription.
  // That nothing waits for its person (billing_pending) can't be shown here: an event waits only
  // for a WorkOS identity nobody here has yet, and with local accounts none ever does. suite-core's
  // own tests show it (test/billing.test.js).
  const db = new DatabaseSync(path.join(dir, 'work.db'), { readOnly: true });
  try {
    const outcomes = Object.fromEntries(db.prepare('SELECT event_id, outcome FROM billing_events').all().map((r) => [r.event_id, r.outcome]));
    assert.deepEqual(outcomes, {
      evt_other_ana: 'foreign', evt_other_ben: 'foreign', evt_work_cleo: 'granted', evt_work_dan: 'granted', evt_work_eva: 'granted',
    });
    assert.deepEqual(db.prepare('SELECT customer_id FROM billing_customers ORDER BY customer_id').all().map((r) => r.customer_id),
      ['cus_test_work_cleo', 'cus_test_work_dan', 'cus_test_work_eva']);
    assert.deepEqual(db.prepare('SELECT ref FROM billing_subscriptions ORDER BY ref').all().map((r) => r.ref),
      ['sub_work_cleo', 'sub_work_dan', 'sub_work_eva']);
  } finally {
    db.close();
  }
});

test('creators’ invitations: the link’s page at the root, and entering makes the account with Pro in every module and its code', async (t) => {
  // A stand-in for the provider's API: a creator's discount is made there, and only when they enter.
  const pay = await fakeServer((req, res, { url, json }) => {
    if (req.method === 'POST' && url.pathname === '/discounts') return json(200, { data: { id: `dsc_test_${pay.requests.length}` } });
    return json(200, { data: {} });
  });
  t.after(pay.close);
  const { base } = await startWork(t, await withFakePay(pay.url));
  const admin = await signedIn(base, 'admin', PASSWORD);
  assert.equal((await admin('GET', '/api/auth/config')).data.app.modules.creator_invitations, true, 'on in Work');
  const made = await admin('POST', '/api/admin/creator-invitations', { name: 'María López', email: 'maria@example.com' });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const { invitation } = made.data;
  assert.deepEqual([invitation.code, invitation.pro_months, invitation.reward], ['MARIA20', 12, { cash: 1000, currency: 'EUR' }],
    'Work’s creators’ terms, a year of Pro');
  assert.deepEqual(pay.requests, [], 'nothing at the provider yet');
  const token = invitation.link.split('/i/')[1];

  // Its page, the host's root's, with the kit's script and Work's legal pages in the person's language.
  const page = await fetch(`${base}/i/${token}`, { redirect: 'manual' });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /\/suite\/creator-invitation\.js/);
  assert.equal((await fetch(`${base}/suite/creator-invitation.js`)).status, 200);
  const visitor = client(base, { cookieName: 'work_sid', headers: { Origin: base } });
  const answer = (await visitor('GET', `/api/creator-invitations/${token}`)).data;
  // Google needs the identity provider: here Work's passwords are its own, as in every test.
  assert.deepEqual([answer.name, answer.email, answer.existing, answer.password, answer.google], ['María López', 'maria@example.com', null, true, false]);
  assert.equal(answer.terms.es, 'https://cronumstudio.com/es/terms/');
  assert.equal(answer.privacy.en, 'https://cronumstudio.com/privacy/');

  const entered = await visitor('POST', `/api/creator-invitations/${token}/accept`, { password: 'maria-password-12', code: 'maria26', locale: 'es' });
  assert.equal(entered.status, 200, JSON.stringify(entered.data));
  assert.deepEqual([entered.data.code, entered.data.discount, entered.data.signed_in], ['MARIA26', true, true]);
  assert.match(visitor.cookie, /work_sid=./, 'signed in');
  // Pro in every module, at once.
  for (const at of ['', ...['tasks', 'next', 'notes', 'projects'].filter((name) => mounted(name)).map((name) => `/${name}`)]) {
    assert.equal((await visitor('GET', `${at}/api/me/entitlements`)).data.plan.id, 'pro', at || '/');
  }
  assert.deepEqual(pay.requests.filter((r) => r.path === '/discounts').map((r) => [r.method, r.body.code, r.body.products]),
    [['POST', 'MARIA26', ['pro-yearly']]], 'the creator’s discount, on the yearly plan only');
  // Their panel shows the code, and the admin the invitation used.
  assert.equal((await visitor('GET', '/api/affiliates/me')).data.codes[0].code, 'MARIA26');
  const listed = (await admin('GET', '/api/admin/creator-invitations')).data.invitations[0];
  assert.deepEqual([listed.status, listed.user.email, listed.code], ['claimed', 'maria@example.com', 'MARIA26']);


  // A link for many, Pro alone for a month: whoever comes writes their email, and nothing goes to the provider.
  const many = (await admin('POST', '/api/admin/creator-invitations', { name: 'Reddit', creator: false, pro_months: 1, uses: 2 })).data.invitation;
  const reader = client(base, { cookieName: 'work_sid', headers: { Origin: base } });
  const read = await reader('POST', `/api/creator-invitations/${many.link.split('/i/')[1]}/accept`, { password: 'reader-password-12', email: 'reader@example.com' });
  assert.deepEqual([read.status, read.data.code, read.data.signed_in], [200, null, true], JSON.stringify(read.data));
  assert.equal((await reader('GET', '/api/me/entitlements')).data.plan.id, 'pro');
  assert.equal(pay.requests.filter((r) => r.path === '/discounts').length, 1, 'no discount for Pro alone');
});

test('payments: Work’s checkout tells the provider the sale is Work’s (billing.app)', async (t) => {
  // A stand-in for the provider's API that keeps what it is asked and answers with a payment link.
  const pay = await fakePay();
  t.after(pay.close);
  const { base } = await startWork(t, await withFakePay(pay.url));
  const admin = await signedIn(base, 'admin', PASSWORD);
  const ana = (await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', display_name: 'Ana' })).data.user
    ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === 'ana');
  const as = await signedIn(base, 'ana', 'ana-password-12');

  // At the root, and from each module that offers Pro: the host's one billing, the same app.
  const where = ['', ...['tasks', 'next'].filter((name) => mounted(name)).map((name) => `/${name}`)];
  for (const at of where) {
    const checkout = await as('POST', `${at}/api/billing/checkout`, { product: 'pro-monthly' });
    assert.equal(checkout.status, 200, `${at || '/'}: ${JSON.stringify(checkout.data)}`);
    assert.match(checkout.data.url, /\/pay\/chk_test_\d+$/);
  }
  assert.deepEqual(pay.requests.map((r) => `${r.method} ${r.path}`), where.map(() => 'POST /checkouts'), 'one checkout each, nothing else asked');
  // On the price the provider sells Work's product by (its catalog): work.config.js names none.
  assert.equal(product.products['pro-monthly'].price, undefined);
  for (const { body } of pay.requests) {
    assert.deepEqual(body, { subject: `user:${ana.id}`, customer: null, product: 'pro-monthly', price: PRICES['pro-monthly'].price, app: 'work' });
  }
});

test('deleting one’s account stops one’s Cronum Work Pro at the provider', async (t) => {
  // A stand-in for the provider's API that keeps what it is asked.
  const pay = await fakePay();
  t.after(pay.close);
  const { base } = await startWork(t, await withFakePay(pay.url));
  const admin = await signedIn(base, 'admin', PASSWORD);
  const ana = (await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', display_name: 'Ana' })).data.user
    ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === 'ana');
  const as = await signedIn(base, 'ana', 'ana-password-12');
  assert.deepEqual(await providerNotifies(base, {
    id: 'work_ana', product: 'pro-monthly', subject: { type: 'user', id: ana.id }, customer: 'cus_test_work_ana', app: 'work',
  }), ['granted']);

  const deletion = await as('POST', '/api/me/deletion', { confirm: true, password: 'ana-password-12' });
  assert.equal(deletion.status, 200, JSON.stringify(deletion.data));
  assert.deepEqual(pay.requests.map(({ method, path: at, body }) => ({ call: `${method} ${at}`, body })),
    [{ call: 'POST /subscriptions/sub_work_ana/cancel', body: { at: 'period_end' } }],
    'it stops renewing when she asks (suite-core ends it at the provider when the account goes)');
});

test('an account deleted takes what Work kept of its payments with it, after ending them (billing.forgetOnRemove)', async (t) => {
  const pay = await fakePay();
  t.after(pay.close);
  const { base, dir } = await startWork(t, await withFakePay(pay.url));
  const admin = await signedIn(base, 'admin', PASSWORD);
  const create = async (name) => (await admin('POST', '/api/admin/users', { username: name, password: `${name}-password-12`, display_name: name })).data.user
    ?? (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === name);
  const ben = await create('ben');
  const cleo = await create('cleo');
  for (const [name, user] of [['ben', ben], ['cleo', cleo]]) {
    assert.deepEqual(await providerNotifies(base, {
      id: `work_${name}`, product: 'pro-monthly', subject: { type: 'user', id: user.id }, customer: `cus_test_work_${name}`, app: 'work',
    }), ['granted']);
  }

  const removed = await admin('DELETE', `/api/admin/users/${ben.id}`);
  assert.equal(removed.status, 200, JSON.stringify(removed.data));
  assert.ok(pay.requests.some(({ method, path: at }) => method === 'POST' && at === '/subscriptions/sub_work_ben/cancel'),
    'his subscription is ended at the provider first');

  const db = new DatabaseSync(path.join(dir, 'work.db'), { readOnly: true });
  try {
    const kept = (table, column) => db.prepare(`SELECT ${column} AS v FROM ${table} ORDER BY ${column}`).all().map((r) => r.v);
    assert.deepEqual(kept('billing_customers', 'customer_id'), ['cus_test_work_cleo'], 'his customer link goes, hers stays');
    assert.deepEqual(kept('billing_subscriptions', 'ref'), ['sub_work_cleo'], 'and his subscription');
    const live = (id) => db.prepare(`SELECT COUNT(*) AS n FROM entitlement_grants WHERE subject_type = 'user' AND subject_id = ?
      AND revoked_at IS NULL`).get(id).n;
    assert.deepEqual([live(ben.id), live(cleo.id)], [0, 1], 'his grant ends, hers goes on');
  } finally {
    db.close();
  }
});

test('storage: what a plan allows counts the files of every module together', async (t) => {
  if (!mounted('tasks', 'projects')) return t.skip('needs Tasks and Projects checked out');
  const { base } = await startWork(t, { PLANS: JSON.stringify({ free: { name: 'Free', 'storage.mb': 1 } }) });
  const admin = await signedIn(base, 'admin', PASSWORD);
  await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', display_name: 'Ana' });
  const as = await signedIn(base, 'ana', 'ana-password-12');
  const { cookie } = as;
  // A photo of 600 KB: a JPEG's first bytes and the rest.
  const photo = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(600 * 1024, 7)]);
  const upload = async (pathname) => {
    const res = await fetch(`${base}${pathname}?name=photo.jpg`, {
      method: 'POST', headers: { Cookie: cookie, Origin: base, 'Content-Type': 'image/jpeg' }, body: photo,
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  const list = (await as('GET', '/tasks/api/bootstrap')).data.lists[0];
  const task = (await as('POST', `/tasks/api/lists/${list.id}/tasks`, { title: 'With a photo' })).data;
  assert.equal((await upload(`/tasks/api/tasks/${task.id}/files`)).status, 201, 'the first fits');
  const project = (await as('POST', '/projects/api/projects', { name: 'Photos' })).data;
  const part = (await as('POST', `/projects/api/projects/${project.id}/tasks`, { title: 'Another photo' })).data;
  const refused = await upload(`/projects/api/tasks/${part.id}/files`);
  assert.equal(refused.status, 402, 'the second, in another module, doesn’t: 1 MB is the person’s, not each module’s');
  assert.deepEqual([refused.data.error, refused.data.feature], ['plan_limit', 'storage.mb']);
});

test('Notes’ pictures: in its own folder, read under /notes/, counted with the other modules’ files', async (t) => {
  if (!mounted('notes', 'tasks')) return t.skip('needs Notes and Tasks checked out');
  const { base, dir } = await startWork(t, { PLANS: JSON.stringify({ free: { name: 'Free', 'storage.mb': 1 } }) });
  const admin = await signedIn(base, 'admin', PASSWORD);
  await admin('POST', '/api/admin/users', { username: 'ben', password: 'ben-password-12', display_name: 'Ben' });
  const as = await signedIn(base, 'ben', 'ben-password-12');
  const { cookie } = as;
  const photo = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(600 * 1024, 7)]);
  const upload = async (pathname) => {
    const res = await fetch(`${base}${pathname}?name=photo.jpg`, {
      method: 'POST', headers: { Cookie: cookie, Origin: base, 'Content-Type': 'image/jpeg' }, body: photo,
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  const note = (await as('POST', '/notes/api/notes', { body: '# With a picture' })).data;
  const saved = await upload(`/notes/api/notes/${note.id}/files`);
  assert.equal(saved.status, 201);
  assert.match(saved.data.url, /^api\/note-files\/\d+$/, 'named relative to the module, so the note reads it under /notes/');
  const served = await fetch(`${base}/notes/${saved.data.url}`, { headers: { Cookie: cookie } });
  assert.equal(served.status, 200);
  assert.equal(Buffer.from(await served.arrayBuffer()).length, photo.length);
  const kept = fs.readdirSync(path.join(dir, 'uploads', 'notes'), { recursive: true })
    .filter((name) => fs.statSync(path.join(dir, 'uploads', 'notes', String(name))).isFile());
  assert.equal(kept.length, 1, 'in Notes’ own folder: another module’s sweep never sees it');
  // 600 KB in Notes and 600 KB more in Tasks don't fit in 1 MB: the person's, not each module's.
  const list = (await as('GET', '/tasks/api/bootstrap')).data.lists[0];
  const task = (await as('POST', `/tasks/api/lists/${list.id}/tasks`, { title: 'And a photo' })).data;
  const refused = await upload(`/tasks/api/tasks/${task.id}/files`);
  assert.deepEqual([refused.status, refused.data.feature], [402, 'storage.mb']);
});

/**
 * The instruction for an assistant that cronumstudio.com/work/ shows (server/ai-instruction.js): read
 * from that site, so public and open to it, made of the modules' own lines, for all of them or the ones asked for.
 */
test('the instruction for the site: Work’s introduction and every module’s lines, short enough for ChatGPT, for the modules asked for', async (t) => {
  const { base } = await startWork(t);
  const tools = new Set((await (await fetch(`${base}/mcp-info`)).json()).tools.map((tool) => tool.name));
  const ask = async (lang, modules) => {
    const query = new URLSearchParams({ ...(lang ? { lang } : {}), ...(modules !== undefined ? { modules } : {}) });
    const res = await fetch(`${base}/api/ai-instruction?${query}`, { headers: { Origin: 'https://cronumstudio.com' } });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*', 'the site reads it');
    return res.json();
  };
  const en = await ask('en');
  for (const lang of ['es', 'fr', 'de', 'it']) {
    const said = await ask(lang);
    assert.equal(said.lang, lang);
    assert.equal(said.intro.length, 2);
    assert.equal(said.lines.length, en.lines.length, `${lang}: as many lines as in English`);
    assert.notEqual(said.lines[0], en.lines[0], `${lang}: in its language`);
  }
  assert.equal((await ask('es-ES')).lang, 'es');
  assert.equal((await ask('xx')).lang, 'en', 'another language gets English');
  assert.equal((await ask('')).lang, 'en');

  // As it is pasted: the introduction, then a line per point.
  assert.equal(en.text, `${en.intro.join('\n\n')}\n\n${en.lines.map((line) => `- ${line}`).join('\n')}`);
  // Every module's lines, and the one they all say, once and last.
  const shared = 'If a tool returns options because a name is ambiguous, ask me which one.';
  assert.deepEqual(en.lines.filter((line) => line === shared), [shared]);
  assert.equal(en.lines.at(-1), shared);
  assert.deepEqual(en.modules, APPS.map(({ mount }) => mount));
  for (const name of ['Tasks', 'Projects', 'Next', 'Notes']) assert.ok(en.lines.some((line) => line.includes(name)), `${name} has its lines`);
  for (const lang of ['en', 'es', 'fr', 'de', 'it']) {
    const said = await ask(lang);
    // What an assistant keeps of it, the lines, fits in a field of ChatGPT's custom instructions.
    assert.ok(said.lines.map((line) => `- ${line}`).join('\n').length < 1500, `${lang}: under 1,500 characters`);
    // Every tool it names, if any, is one of the connector's, by the name it has there.
    const named = said.lines.join(' ').match(/\b[a-z]+(?:_[a-z]+)+\b/g) || [];
    assert.deepEqual(named.filter((name) => !tools.has(name)), [], `${lang}: only the connector’s tools`);
  }

  // Only some modules: theirs, in Work's order, and an introduction that names only them.
  const some = await ask('en', 'notes,tasks');
  assert.deepEqual(some.modules, ['tasks', 'notes']);
  assert.match(some.intro[0], /my tasks \(Tasks\) and my notebook \(Notes\)\./);
  assert.match(some.intro[1], /about Tasks or Notes,/);
  assert.ok(!some.text.includes('Projects') && !some.text.includes('Next'), some.text);
  assert.equal(some.lines.at(-1), shared, 'the line they all say, still once and last');
  assert.deepEqual(some.lines.slice(0, -1), en.lines.filter((line) => /\bTasks\b|\bNotes\b/.test(line) && line !== shared));
  const one = await ask('es', 'next');
  assert.match(one.intro[0], /Cronum Work: mi registro del avance de mis proyectos \(Next\)\./);
  assert.match(one.intro[1], /sobre Next,/);
  assert.deepEqual((await ask('en', 'focus,')).modules, en.modules, 'none known: every one');
});

test('a module that isn’t one stops the start, saying which', () => {
  const run = spawnSync(process.execPath, [SERVER], {
    env: { ...process.env, MODULES: 'focus', PORT: '0', DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'work-test-')) },
    encoding: 'utf8', timeout: 20000,
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /\[work\] MODULES: "focus" is not a module of Cronum Work/);
});

/**
 * The phone app: the connect page, a device token from the
 * signed-in web, a web session from that token at the path the app asks for, and the session ending
 * with the device.
 */
test('the phone app connects: a device token, a web session from it, and both end together', async (t) => {
  const { base } = await startWork(t);
  const REDIRECT = 'com.cronumstudio.work:/auth';
  assert.equal((await fetch(`${base}/devices/connect`, { redirect: 'manual' })).status, 200);

  const { cookie } = await signedIn(base, 'admin', PASSWORD);
  const verifier = 'v'.repeat(64);
  const challenge = (await import('node:crypto')).createHash('sha256').update(verifier).digest('base64url');
  const codes = await fetch(`${base}/api/devices/codes`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: base },
    body: JSON.stringify({ code_challenge: challenge, redirect_uri: REDIRECT, name: 'Test phone', platform: 'ios' }),
  });
  assert.equal(codes.status, 201);
  const { code } = await codes.json();
  const exchange = await fetch(`${base}/api/devices/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, code_verifier: verifier, redirect_uri: REDIRECT }),
  });
  assert.equal(exchange.status, 200);
  const { token } = await exchange.json();
  assert.match(token, /^workdev_/);
  const bearer = { Authorization: `Bearer ${token}` };

  const issued = await fetch(`${base}/api/devices/web-session`, { method: 'POST', headers: bearer });
  assert.equal(issued.status, 201);
  const { url } = await issued.json();
  // The app loads it straight into its web view, as the page itself: no site started it. (Node's
  // fetch always says `Sec-Fetch-Mode: cors`, which the route refuses since suite-core 0.114.1, so
  // this load goes through node:http with the headers a WebView sends.)
  const opened = await new Promise((resolve, reject) => {
    http.get(`${base}${url}&next=${encodeURIComponent('/tasks/')}`, {
      headers: { 'Sec-Fetch-Site': 'none', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document' },
    }, (res) => { res.resume(); resolve(res); }).on('error', reject);
  });
  assert.equal(opened.statusCode, 302);
  assert.equal(new URL(opened.headers.location, base).pathname, '/tasks/');
  const session = opened.headers['set-cookie'].find((c) => c.startsWith('work_sid=')).split(';')[0];
  const me = await fetch(`${base}/api/auth/me`, { headers: { Cookie: session } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.username, 'admin');

  // The app signs out with its own token: its web session ends with it, the web's own doesn't.
  assert.equal((await fetch(`${base}/api/devices/current`, { method: 'DELETE', headers: bearer })).status, 200);
  const whoIs = async (c) => (await (await fetch(`${base}/api/auth/me`, { headers: { Cookie: c } })).json()).user;
  assert.equal(await whoIs(session), null);
  assert.equal((await whoIs(cookie)).username, 'admin');
});

/**
 * Notices on the phone app (suite-core native-push.js): with no APNs or FCM
 * credentials Work starts and only warns, the app registers its push token with its device token,
 * the list of devices says which get notices, and signing the app out forgets the token.
 */
test('the phone app registers for notices: kept with its device, gone when it signs out, and no keys only warn', async (t) => {
  const { base, dir, log } = await startWork(t, {
    APNS_KEY_ID: '', APNS_TEAM_ID: '', APNS_PRIVATE_KEY: '', APNS_TOPIC: '', FCM_SERVICE_ACCOUNT: '',
  });
  // A warning by the variables' names, never an error: Work runs with both platforms off.
  assert.match(log(), /push\.native: notices for iPhones are off, these are missing: APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY/);
  assert.match(log(), /push\.native: notices for Android phones are off, this is missing: FCM_SERVICE_ACCOUNT/);

  const REDIRECT = 'com.cronumstudio.work:/auth';
  const { cookie } = await signedIn(base, 'admin', PASSWORD);
  const verifier = 'w'.repeat(64);
  const challenge = (await import('node:crypto')).createHash('sha256').update(verifier).digest('base64url');
  const codes = await fetch(`${base}/api/devices/codes`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: base },
    body: JSON.stringify({ code_challenge: challenge, redirect_uri: REDIRECT, name: 'Test iPhone', platform: 'ios' }),
  });
  assert.equal(codes.status, 201);
  const { code } = await codes.json();
  const exchange = await fetch(`${base}/api/devices/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, code_verifier: verifier, redirect_uri: REDIRECT }),
  });
  assert.equal(exchange.status, 200);
  const { token } = await exchange.json();
  const bearer = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  // Only with the device's token, never the web's session.
  const apnsToken = 'ab'.repeat(32);
  const body = JSON.stringify({ platform: 'ios', token: apnsToken, environment: 'sandbox', lang: 'es' });
  assert.equal((await fetch(`${base}/api/devices/push`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: base }, body,
  })).status, 401);
  const registered = await fetch(`${base}/api/devices/push`, { method: 'POST', headers: bearer, body });
  assert.equal(registered.status, 200);
  assert.deepEqual(await registered.json(), { ok: true, platform: 'ios', environment: 'sandbox', sending: false });

  const devices = await (await fetch(`${base}/api/me/devices`, { headers: { Cookie: cookie } })).json();
  assert.equal(devices.length, 1);
  assert.equal(devices[0].name, 'Test iPhone');
  assert.equal(devices[0].notifications, true);

  // In Work's one database (suite migration 24), one row for the device.
  const tokensInDb = () => {
    const db = new DatabaseSync(path.join(dir, 'work.db'), { readOnly: true });
    try {
      return db.prepare('SELECT platform, token, environment, lang FROM device_push_tokens').all().map((r) => ({ ...r }));
    } finally {
      db.close();
    }
  };
  assert.deepEqual(tokensInDb(), [{ platform: 'ios', token: apnsToken, environment: 'sandbox', lang: 'es' }]);

  // The app signs out with its own token: the device and its push token go together.
  assert.equal((await fetch(`${base}/api/devices/current`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/me/devices`, { headers: { Cookie: cookie } })).json(), []);
  assert.deepEqual(tokensInDb(), []);
  assert.doesNotMatch(log(), /error/i, 'nothing said as an error');
});

test('a link to Work opens the phone app: both files with the install’s values, the shell still at /', async (t) => {
  const SHA = '14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5';
  const { base, log } = await startWork(t, { APPLE_TEAM_ID: 'ABCDE12345', APNS_TEAM_ID: '', ANDROID_CERT_SHA256: SHA });
  assert.doesNotMatch(log(), /appLinks/, 'nothing missing, nothing said');
  const apple = await fetch(`${base}/.well-known/apple-app-site-association`, { redirect: 'manual' });
  assert.equal(apple.status, 200);
  assert.equal(apple.headers.get('content-type'), 'application/json');
  const [details] = (await apple.json()).applinks.details;
  assert.deepEqual(details.appIDs, ['ABCDE12345.com.cronumstudio.work']);
  const pages = details.components.filter((c) => !c.exclude).map((c) => c['/']);
  assert.deepEqual(pages, ['/', '/w/*', '/tasks/*', '/notes/*', '/projects/*', '/next/*']);
  const excluded = details.components.filter((c) => c.exclude).map((c) => c['/']);
  for (const pattern of ['/api/*', '/*/api/*', '/auth/*', '/devices/*', '/mcp*', '/admin*']) assert.ok(excluded.includes(pattern), pattern);
  const android = await fetch(`${base}/.well-known/assetlinks.json`, { redirect: 'manual' });
  assert.equal(android.status, 200);
  assert.deepEqual((await android.json())[0].target, {
    namespace: 'android_app', package_name: 'com.cronumstudio.work', sha256_cert_fingerprints: [SHA],
  });
  // The shell is still the root's page.
  assert.match(await (await fetch(base)).text(), /<script type="module" src="\/w\/work\.js"><\/script>/);
});

test('a link to Work without the install’s values opens the browser, as before, and Work says what is missing', async (t) => {
  const { base, log } = await startWork(t, { APPLE_TEAM_ID: '', APNS_TEAM_ID: '', ANDROID_CERT_SHA256: '' });
  assert.match(log(), /appLinks: links don’t open the iPhone app, APPLE_TEAM_ID is missing/);
  assert.match(log(), /appLinks: links don’t open the Android app, ANDROID_CERT_SHA256 is missing/);
  for (const file of ['apple-app-site-association', 'assetlinks.json']) {
    const res = await fetch(`${base}/.well-known/${file}`, { redirect: 'manual' });
    assert.deepEqual([res.status, await res.json()], [404, { error: 'not_found' }], file);
  }
});

test('the first start asks nothing', async (t) => {
  const { base } = await startWork(t);
  const as = await signedIn(base, 'admin', PASSWORD);

  // The first start asks nothing (public/js/home.js): no screen of questions between the modules
  // and what comes next, and nothing of theirs left in the page or its styles.
  const home = fs.readFileSync(path.join(ROOT, 'public/js/home.js'), 'utf8');
  assert.doesNotMatch(home, /firstQuestions|first-answers|first_questions|first_code/);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'public/css/home.css'), 'utf8'), /work-home__question|work-home--questions/);
  // Nor does the server: nothing says there are questions, their routes are not there, and what
  // was answered once is gone with its table (suite-core's host migration 13).
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'server/index.js'), 'utf8'), /firstQuestions/);
  const first = (await as('GET', '/api/modules')).data;
  assert.equal('first_questions' in first, false);
  assert.equal('first_code' in first, false);
  assert.equal((await as('PUT', '/api/me/first-answers', { heard_from: 'producthunt' })).status, 404);
  assert.equal((await as('GET', '/api/admin/users/1/first-answers')).status, 404);
});

test('released: no beta mark and no Feedback button on the rail, nor its route on the server', async (t) => {
  const { base } = await startWork(t, { FEEDBACK_LIST: '1' });
  const as = await signedIn(base, 'admin', PASSWORD);
  assert.equal((await as('GET', '/api/feedback')).status, 404, 'an old FEEDBACK_LIST left in an install does nothing');
  assert.equal((await as('POST', '/api/feedback', { text: 'Hola' })).status, 404);
  const shell = fs.readFileSync(path.join(ROOT, 'shell/work.js'), 'utf8');
  assert.doesNotMatch(shell, /cw-rail__beta|cw-rail__feedback|\/api\/feedback|shell\.beta|shell\.feedback/);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'shell/shell.css'), 'utf8'), /cw-rail__beta|cw-feedback/);
  for (const lang of ['en', 'es', 'fr', 'de', 'it']) {
    const keys = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, `public/i18n/${lang}.json`), 'utf8')));
    assert.deepEqual(keys.filter((k) => /^shell\.(beta|feedback)|^errors\.feedback_off$/.test(k)), [], lang);
  }
});

test('a new version comes in by itself while Work is out of sight, with no notice to press (suite-core quietly)', () => {
  const shell = fs.readFileSync(path.join(ROOT, 'shell/work.js'), 'utf8');
  assert.match(shell, /watchAppVersion\(\{ app: APP, quietly: true, show: /);
  // Another window's reload brings it the same way, not with the notice.
  assert.match(shell, /watchNewCode\(\{ onNew: \(\) => updates\?\.check\(\) \}\)/);
});

/**
 * The early access for cronumstudio.com (server/early-access.js): the site's banner and its date
 * come from Work's own variables, so changing EARLY_ACCESS_UNTIL moves the plans and the site together.
 */
test('the early access for the site: public, from EARLY_ACCESS_UNTIL, with the last day Settings › Plan shows', async (t) => {
  const { base } = await startWork(t, { PLANS: 'cronum-work', EARLY_ACCESS_PLAN: 'pro', EARLY_ACCESS_UNTIL: '2099-11-17' });
  const res = await fetch(`${base}/api/early-access`, { headers: { Origin: 'https://cronumstudio.com' } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), '*', 'the site reads it');
  assert.deepEqual(await res.json(), { active: true, plan: 'pro', until: '2099-11-17T00:00:00.000Z', last_day: '2099-11-16', founder_last_day: null });

  // Once that day comes, or without the plan, no banner.
  const env = { EARLY_ACCESS_PLAN: 'pro', EARLY_ACCESS_UNTIL: '2026-11-18' };
  assert.equal(earlyAccessOf(env, Date.parse('2026-11-17T23:59:59Z')).active, true, '17 November is still in it');
  assert.equal(earlyAccessOf(env, Date.parse('2026-11-18T00:00:00Z')).active, false);
  assert.equal(earlyAccessOf(env).last_day, '2026-11-17');
  assert.deepEqual(earlyAccessOf({ EARLY_ACCESS_UNTIL: '2026-11-18' }), { active: false, plan: null, until: null, last_day: null, founder_last_day: null });

  // The launch offer's banner: only between the end of the early access and FOUNDER_JOIN_UNTIL.
  const offer = { ...env, FOUNDER_JOIN_UNTIL: '2026-11-22' };
  assert.equal(earlyAccessOf(offer, Date.parse('2026-11-17T23:59:59Z')).founder_last_day, null);
  assert.equal(earlyAccessOf(offer, Date.parse('2026-11-18T00:00:00Z')).founder_last_day, '2026-11-21');
  assert.equal(earlyAccessOf(offer, Date.parse('2026-11-22T00:00:00Z')).founder_last_day, null);
  assert.equal(earlyAccessOf(env, Date.parse('2026-11-19T00:00:00Z')).founder_last_day, null, 'without the variable, none');
});

test('the stores: Work’s products in the phone app, the founder’s in place of the yearly one, off without STORE_BILLING', async (t) => {
  const fakeStore = new URL('./fake-store.js', import.meta.url).href;
  const pay = await withFakePay();
  const { base } = await startWork(t, {
    ...pay, EARLY_ACCESS_UNTIL: '2099-01-01', STORE_BILLING: 'test-store', TEST_STORE_AUTH: 'Bearer test-store-auth-value', TEST_STORE_KEY: 'test-store-key',
    NODE_OPTIONS: `${pay.NODE_OPTIONS} --import=${fakeStore}`,
  });
  assert.equal((await fetch(`${base}/api/billing/stores/offer`)).status, 401);
  assert.equal((await (await fetch(`${base}/api/auth/config`)).json()).app.modules.stores, true);
  for (const name of ['tasks', 'next'].filter((one) => mounted(one))) {
    assert.equal((await (await fetch(`${base}/${name}/api/auth/config`)).json()).app.host.stores, true, name);
  }
  const admin = await signedIn(base, 'admin', PASSWORD);
  await admin('POST', '/api/admin/users', { username: 'ines', password: 'ines-password-12', display_name: 'Ines' });
  const as = await signedIn(base, 'ines', 'ines-password-12');
  const offer = await as('GET', '/api/billing/stores/offer');
  assert.equal(offer.status, 200, JSON.stringify(offer.data));
  assert.equal(offer.data.blocked, null);
  assert.deepEqual(offer.data.products.map((one) => [one.key, one.founder, one.app_store, one.play_store]), [
    ['store-pro-monthly', false, 'com.cronumstudio.work.pro.monthly', 'work_pro:monthly'],
    ['store-pro-founder', true, 'com.cronumstudio.work.pro.founder', 'work_pro:founder'],
  ], 'a founder is offered the founder’s product, not the yearly one');

  const off = await startWork(t, { PLANS: 'cronum-work' });
  assert.equal((await fetch(`${off.base}/api/billing/stores/offer`)).status, 404, 'without STORE_BILLING nothing is there');
  assert.equal((await (await fetch(`${off.base}/api/auth/config`)).json()).app.modules.stores, undefined);
});

test('the calendar in Google Calendar, Outlook or Apple Calendar: Pro’s link, read signed out, with what has a date in the modules', async (t) => {
  if (!mounted('tasks')) return t.skip('needs Tasks checked out');
  const { base } = await startWork(t, { PLANS: 'cronum-work' });
  const admin = await signedIn(base, 'admin', PASSWORD);
  const { id } = (await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', display_name: 'Ana' })).data;
  const ana = await signedIn(base, 'ana', 'ana-password-12');
  assert.equal((await ana('GET', '/tasks/api/auth/config')).data.app.host.calendarFeed, true, 'Settings has its section in every module');
  // Free: Pro's.
  assert.deepEqual((await ana('GET', '/api/me/calendar-feed')).data, { included: false, feed: null });
  const refused = await ana('POST', '/api/me/calendar-feed');
  assert.deepEqual([refused.status, refused.data.error, refused.data.feature], [402, 'plan_feature', 'calendar.feed']);
  // Pro: made, and read by a calendar app with no session.
  assert.equal((await admin('POST', '/api/admin/grants', { subject_type: 'user', subject_id: id, plan: 'pro' })).status, 201);
  const list = (await ana('GET', '/tasks/api/bootstrap')).data.lists[0];
  const today = new Date().toISOString().slice(0, 10);
  await ana('PATCH', `/tasks/api/lists/${list.id}`, { settings: { show_due_dates: true } });
  const task = (await ana('POST', `/tasks/api/lists/${list.id}/tasks`, { title: 'Dentist, at 9', due_date: today })).data;
  // A weekly one: the task today, and the weeks after it as days of their own (Tasks 1.153.0).
  const gym = (await ana('POST', `/tasks/api/lists/${list.id}/tasks`, { title: 'Gym', due_date: today, repeat: 'weekly' })).data;
  const weeksOn = (n) => new Date(Date.parse(`${today}T12:00:00Z`) + 7 * n * 86400000).toISOString().slice(0, 10);
  const span = (await ana('GET', `/api/calendar?from=${today}&to=${weeksOn(2)}`)).data.items.filter((item) => item.title === 'Gym');
  assert.deepEqual(span.map((item) => [item.type, item.id, item.start]),
    [['task', gym.id, today], ['repeat', `${gym.id}-${weeksOn(1)}`, weeksOn(1)], ['repeat', `${gym.id}-${weeksOn(2)}`, weeksOn(2)]],
    'the calendar has the task and the two weeks after it');
  assert.equal(span[1].url, `/tasks/?list=${list.id}&task=${gym.id}`, 'a day ahead opens the task itself');
  const { feed } = (await ana('POST', '/api/me/calendar-feed')).data;
  assert.match(feed.url, /\/api\/calendar\/feed\/[A-Za-z0-9_-]{32}\.ics$/);
  const res = await fetch(feed.url.replace(/^https?:\/\/[^/]+/, base));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/calendar; charset=utf-8');
  const body = await res.text();
  assert.match(body, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
  assert.match(body, /\r\nX-WR-CALNAME:Cronum Work\r\n/);
  assert.match(body, new RegExp(`\r\nUID:tasks-task-${task.id}@[^\r]+\r\n`), 'Tasks’ task, by its id');
  assert.ok(body.includes('\r\nSUMMARY:Dentist\\, at 9\r\n'), 'its title, the comma escaped');
  assert.match(body, new RegExp(`\r\nDTSTART;VALUE=DATE:${today.replaceAll('-', '')}\r\n`));
  assert.match(body, new RegExp(`\r\nUID:tasks-repeat-${gym.id}-${weeksOn(1)}@[^\r]+\r\nDTSTAMP:[^\r]+\r\nDTSTART;VALUE=DATE:${weeksOn(1).replaceAll('-', '')}\r\n`),
    'each week ahead of the weekly one, an event of its own on its day');
  // The link covers a year from 60 days ago: 305 days ahead, so today and the 43 weeks after it.
  assert.equal(body.split('\r\nSUMMARY:Gym\r\n').length - 1, 44, 'the weekly one, each week up to where the link ends');
  // Turned off: the link answers no more.
  await ana('DELETE', '/api/me/calendar-feed');
  assert.equal((await fetch(feed.url.replace(/^https?:\/\/[^/]+/, base))).status, 404);
});

test('the administrator’s connector: its own address and sign-in beside the one /mcp, only for an administrator, and the server’s rules', async (t) => {
  const { base } = await startWork(t, { ADMIN_MCP_TEST_EMAILS: 'tester+*@example.com', PLANS: 'cronum-work' });
  const RETURN = 'https://claude.ai/api/mcp/auth_callback';
  const formOf = (data) => new URLSearchParams(Object.entries(data).filter(([, v]) => v != null)).toString();

  // Found as Claude finds it: the 401's metadata, its own resource and issuer.
  const knock = await rpc(base, null, 'tools/list', {}, { path: '/admin/mcp' });
  assert.equal(knock.status, 401);
  const resource = await (await fetch(`${base}/.well-known/oauth-protected-resource/admin/mcp`)).json();
  assert.deepEqual([resource.resource, resource.authorization_servers], [`${base}/admin/mcp`, [`${base}/oauth/admin`]]);
  const issuer = await (await fetch(`${base}/.well-known/oauth-authorization-server/oauth/admin`)).json();
  assert.equal(issuer.authorization_endpoint, `${base}/oauth/admin/authorize`);

  // Someone who isn't an administrator gets no code.
  const admin = await signedIn(base, 'admin', PASSWORD);
  assert.equal((await admin('POST', '/api/admin/users', { username: 'ana', password: 'ana-password-12', email: 'ana@example.com' })).status, 201);
  const client = await (await fetch(`${base}/oauth/admin/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_name: 'Claude', redirect_uris: [RETURN], token_endpoint_auth_method: 'none' }),
  })).json();
  const ask = () => {
    const verifier = crypto.randomBytes(32).toString('base64url');
    return {
      verifier,
      params: {
        response_type: 'code', client_id: client.client_id, redirect_uri: RETURN, state: 's', code_challenge_method: 'S256',
        code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), resource: `${base}/admin/mcp`,
      },
    };
  };
  const allow = (params, username, password) => fetch(`${base}/oauth/admin/authorize`, {
    method: 'POST', redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Sec-Fetch-Site': 'same-origin' },
    body: formOf({ ...params, username, password, decision: 'allow' }),
  });
  const refused = await allow(ask().params, 'ana', 'ana-password-12');
  assert.equal(refused.status, 400);
  assert.equal(refused.headers.get('location'), null);
  assert.match(await refused.text(), /Only an administrator of Cronum Work can connect this/);

  // The administrator: a code, and a token for the connector that the one /mcp doesn't take.
  const asked = ask();
  const given = await allow(asked.params, 'admin', PASSWORD);
  const code = new URL(given.headers.get('location')).searchParams.get('code');
  const tokens = await (await fetch(`${base}/oauth/admin/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formOf({ grant_type: 'authorization_code', code, redirect_uri: RETURN, client_id: client.client_id, code_verifier: asked.verifier }),
  })).json();
  assert.match(tokens.access_token, /^mcpat_/);
  assert.equal((await rpc(base, tokens.access_token, 'tools/list')).status, 401, 'the one /mcp doesn’t take it');
  const listed = (await rpc(base, tokens.access_token, 'tools/list', {}, { path: '/admin/mcp' })).json.result.tools.map((tool) => tool.name);
  for (const name of ['find_accounts', 'get_account', 'set_account_plan', 'disable_account', 'create_test_account', 'delete_test_account', 'list_affiliates']) {
    assert.ok(listed.includes(name), name);
  }
  assert.ok(!listed.some((name) => /^(tasks|projects|next|notes|work)_/.test(name)), 'none of the modules’ tools');
  const connector = mcp(base, tokens.access_token, { path: '/admin/mcp' });

  // What Ana keeps is hers: the connector sees her account, never her tasks.
  if (mounted('tasks')) {
    const ana = await signedIn(base, 'ana', 'ana-password-12');
    const list = (await ana('GET', '/tasks/api/bootstrap')).data.lists[0];
    assert.equal((await ana('POST', `/tasks/api/lists/${list.id}/tasks`, { title: 'Ana’s private errand' })).status, 201);
  }
  const seen = await connector('get_account', { account: 'ana@example.com' });
  assert.equal(seen.isError, false, seen.text);
  assert.equal(JSON.parse(seen.text).email, 'ana@example.com');
  assert.ok(!seen.text.includes('private errand'), 'metadata, never content');

  // Test accounts: only with an allowed email, and only those deleted.
  assert.match((await connector('create_test_account', { email: 'someone@example.com' })).text, /emails for test accounts/);
  const made = JSON.parse((await connector('create_test_account', { email: 'tester+work@example.com', plan: 'pro', ends_at: '2099-12-31' })).text);
  assert.deepEqual([made.account.test_account, made.account.plan.id], [true, 'pro']);
  assert.match((await connector('delete_test_account', { account: 'ana@example.com' })).text, /can’t be deleted from here/);
  assert.equal(JSON.parse((await connector('delete_test_account', { account: 'tester+work@example.com' })).text).ok, true);

  // In /admin › Activity, as the connector's; /admin › Connector lists it.
  const activity = (await admin('GET', '/api/admin/audit?action=admin.&limit=100')).data.entries;
  assert.ok(activity.some((e) => e.action === 'admin.user.remove' && e.meta.via?.startsWith('admin MCP')));
  assert.ok(activity.some((e) => e.action === 'admin.mcp.refused'));
  const panel = (await admin('GET', '/api/admin/mcp')).data;
  assert.deepEqual([panel.endpoint, panel.test_emails, panel.connections.length], [`${base}/admin/mcp`, ['tester+*@example.com'], 1]);
  assert.equal((await admin('GET', '/api/auth/config')).data.app.modules.adminMcp, true, 'the panel shows its tab');
});
