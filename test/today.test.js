/**
 * The day's page (public/today/, today.js): what it decides as plain data (today-layout.js), read
 * here as the browser reads it, on an answer shaped as suite-core's GET /api/day gives it; its
 * texts in every language; and the shell opening it in a window of its own (places.js, work.js).
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// The page's `../suite/…` is the kit the server serves from server/suite/web: found there.
import '../server/suite/tools/web-resolve.mjs';
import { hostPageOf, openedBy, DAY_PAGE, placeOf } from '../shell/places.js';

const {
  VIEWS, viewOf, searchOf, daysLate, lateness, lateTier, byModule, inDayOrder, doneCounts, emptyIn, appShellAddress,
} = await import('../public/js/today-layout.js');

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const LANGS = ['en', 'es', 'fr', 'de', 'it'];

/** An answer as GET /api/day gives it (the contract of the daily summary): two modules, a bit of everything. */
const MODULES = [
  { mount: 'tasks', name: 'Tasks', color: '#EF4B2A', icon: '/tasks/icons/favicon.svg' },
  { mount: 'projects', name: 'Projects', color: '#C2389E', icon: '/projects/icons/favicon.svg' },
  { mount: 'next', name: 'Next', color: '#0A8FB8', icon: '/next/icons/favicon.svg' },
  { mount: 'notes', name: 'Notes', color: '#7C3AED', icon: '/notes/icons/favicon.svg' },
];
const ANSWER = {
  date: '2026-11-04',
  modules: MODULES,
  overdue: [
    { module: 'projects', type: 'task', id: 4, title: 'Send the offer', date: '2026-09-30', where: 'Web', url: '/projects/?project=2&task=4' },
    { module: 'tasks', type: 'task', id: 7, title: 'Call the bank', date: '2026-10-28', where: 'Home', url: '/tasks/?list=3&task=7' },
    { module: 'tasks', type: 'task', id: 9, title: 'Pay the rent', date: '2026-11-03', where: 'Home', url: '/tasks/?list=3&task=9' },
  ],
  today: [
    { module: 'tasks', type: 'task', id: 11, title: 'Dentist', date: '2026-11-04', where: 'Home', url: '/tasks/?list=3&task=11' },
    { module: 'tasks', type: 'task', id: 12, title: 'Read the draft', date: '2026-11-04', where: 'Work', url: '/tasks/?list=5&task=12', planned: true },
  ],
  done: [
    { module: 'notes', type: 'note', id: 55, title: 'Meeting', at: '2026-11-04T17:10:00Z', where: 'Inbox', url: '/notes/#/n/55', kind: 'written' },
    { module: 'next', type: 'entry', id: 3, title: 'Sent the plan', at: '2026-11-04T15:00:00Z', where: 'Work › main', url: '/next/#/p/1', kind: 'logged' },
    { module: 'tasks', type: 'task', id: 8, title: 'Buy bread', at: '2026-11-04T09:00:00Z', where: 'Home', url: '/tasks/?list=3&task=8', kind: 'completed' },
    { module: 'projects', type: 'task', id: 5, title: 'Draft the plan', at: '2026-11-04T08:00:00Z', where: 'Web', url: '/projects/?project=2&task=5', kind: 'completed' },
  ],
};

test('the view an address opens: ?v=done the done list, anything else today’s; each view’s own address', () => {
  assert.deepEqual(VIEWS, ['plan', 'done']);
  assert.equal(viewOf('?v=done'), 'done');
  assert.equal(viewOf('v=done'), 'done');
  assert.equal(viewOf(''), 'plan');
  assert.equal(viewOf('?v=plan'), 'plan');
  assert.equal(viewOf('?v=nonsense'), 'plan');
  assert.equal(viewOf(undefined), 'plan');
  assert.equal(searchOf('done'), '?v=done');
  assert.equal(searchOf('plan'), '', 'today’s is the page’s own address');
});

test('how late something carried over is: the days, then as Intl says it, warming with the days', () => {
  assert.equal(daysLate('2026-11-03', '2026-11-04'), 1);
  assert.equal(daysLate('2026-10-28', '2026-11-04'), 7);
  assert.equal(daysLate('2026-03-28', '2026-03-30'), 2, 'a summer time change doesn’t make a day longer');
  assert.equal(daysLate('2026-11-04', '2026-11-04'), 0);
  assert.equal(daysLate('2026-11-05', '2026-11-04'), 0, 'not late');
  assert.equal(daysLate(null, '2026-11-04'), 0);
  assert.deepEqual(lateness(1), { value: 1, unit: 'day' });
  assert.deepEqual(lateness(13), { value: 13, unit: 'day' });
  assert.deepEqual(lateness(14), { value: 2, unit: 'week' });
  assert.deepEqual(lateness(45), { value: 6, unit: 'week' });
  assert.deepEqual(lateness(60), { value: 2, unit: 'month' });
  assert.deepEqual(lateness(200), { value: 7, unit: 'month' });
  assert.deepEqual(lateness(400), { value: 1, unit: 'year' });
  assert.deepEqual(lateness(800), { value: 2, unit: 'year' });
  // What the page writes with it (today.js lateLabel): Intl's words in each language.
  const said = (lang, days) => {
    const { value, unit } = lateness(days);
    return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-value, unit);
  };
  assert.equal(said('es', 1), 'ayer');
  assert.equal(said('es', 3), 'hace 3 días');
  assert.equal(said('en', 21), '3 weeks ago');
  assert.equal(said('en', 1), 'yesterday');
  assert.deepEqual([1, 2, 6, 7, 29, 30, 400].map(lateTier), ['day', 'days', 'days', 'week', 'week', 'month', 'month']);
});

test('the rows of each module together, in the order the host lists its modules, as they came within each', () => {
  const groups = byModule(ANSWER.overdue, MODULES);
  assert.deepEqual(groups.map((g) => g.module.mount), ['tasks', 'projects'], 'the host’s order, not the rows’');
  assert.deepEqual(groups[0].items.map((i) => i.id), [7, 9], 'oldest first, as the host sorted them');
  assert.equal(groups[0].module.color, '#EF4B2A');
  assert.deepEqual(byModule([], MODULES), [], 'a module with nothing has no group');
  const stray = byModule([{ module: 'focus', id: 1 }, { module: 'tasks', id: 2 }], MODULES);
  assert.deepEqual(stray.map((g) => g.module.mount), ['tasks', 'focus'], 'one the list doesn’t name comes after');
  assert.deepEqual(stray[1].module, { mount: 'focus', name: 'focus' });
});

test('what was done reads as the day went: half past midnight before eleven, in each module too', () => {
  // As the host answers it: the latest first, the same instant in the modules' order.
  const done = [
    { module: 'tasks', id: 1, title: 'Late', at: '2026-11-07T10:25:00Z' },
    { module: 'tasks', id: 2, title: 'Also late', at: '2026-11-07T10:24:00Z' },
    { module: 'next', id: 3, title: 'Same instant, Next', at: '2026-11-06T23:58:00Z' },
    { module: 'tasks', id: 4, title: 'Night', at: '2026-11-06T23:57:00Z' },
    { module: 'notes', id: 5, title: 'Same instant, Notes', at: '2026-11-06T23:58:00Z' },
    { module: 'tasks', id: 6, title: 'No instant', at: 'never' },
  ];
  const ordered = inDayOrder(done);
  assert.deepEqual(ordered.map((i) => i.id), [4, 3, 5, 2, 1, 6], 'the earliest first; the same instant as it came; none last');
  assert.deepEqual(byModule(ordered, MODULES).find((g) => g.module.mount === 'tasks').items.map((i) => i.id), [4, 2, 1, 6]);
  assert.deepEqual(done.map((i) => i.id), [1, 2, 3, 4, 5, 6], 'the answer itself is left as it was');
  assert.deepEqual(inDayOrder(ANSWER.done).map((i) => i.id), [5, 8, 3, 55]);
  assert.deepEqual(inDayOrder(null), []);
  assert.deepEqual(inDayOrder(), []);
});

test('the done list’s line counts tasks, steps where they were logged, and notes, without what has none', () => {
  assert.deepEqual(doneCounts(ANSWER.done, MODULES), [
    { kind: 'completed', n: 2 },
    { kind: 'logged', n: 1, name: 'Next' },
    { kind: 'written', n: 1 },
  ], 'a task of Projects counts as a task too');
  assert.deepEqual(doneCounts(ANSWER.done.filter((i) => i.kind === 'written'), MODULES), [{ kind: 'written', n: 1 }]);
  assert.deepEqual(doneCounts([], MODULES), []);
  assert.equal(emptyIn('plan', ANSWER), false);
  assert.equal(emptyIn('done', ANSWER), false);
  assert.equal(emptyIn('plan', { ...ANSWER, overdue: [], today: [] }), true);
  assert.equal(emptyIn('plan', { ...ANSWER, overdue: [] }), false, 'today’s alone is something');
  assert.equal(emptyIn('done', { ...ANSWER, done: [] }), true);
  assert.equal(emptyIn('done', null), false, 'nothing asked yet is not empty');
});

test('the count line reads as in the evening notice: "7 tasks, 2 steps in Next, and 1 note"', () => {
  for (const lang of LANGS) {
    const catalog = JSON.parse(read(`public/i18n/${lang}.json`));
    const rules = new Intl.PluralRules(lang);
    const say = (key, vars) => {
      const value = catalog[key];
      const text = typeof value === 'object' ? value[rules.select(vars.n)] ?? value.other : value;
      return text.replace(/\{(\w+)\}/g, (m, name) => String(vars[name] ?? m));
    };
    const line = new Intl.ListFormat(lang, { type: 'conjunction' }).format([
      say('today.count.completed', { n: 7 }), say('today.count.logged', { n: 2, name: 'Next' }), say('today.count.written', { n: 1 }),
    ]);
    if (lang === 'es') assert.equal(line, '7 tareas, 2 pasos en Next y 1 nota');
    if (lang === 'en') assert.equal(line, '7 tasks, 2 steps in Next, and 1 note');
    assert.ok(!/\{/.test(line), `${lang}: ${line}`);
  }
});

test('in Work’s app, the page loaded on its own goes to the shell with itself in a window; never framed, nor outside the app', () => {
  const app = 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 CronumWorkApp/1.4.0';
  assert.equal(appShellAddress({ href: 'https://work.example/today/', userAgent: app }), '/?open=%2Ftoday%2F');
  assert.equal(appShellAddress({ href: 'https://work.example/today/?v=done', userAgent: app }), '/?open=%2Ftoday%2F%3Fv%3Ddone');
  assert.equal(appShellAddress({ href: 'https://work.example/today/', userAgent: app, framed: true }), null, 'the shell’s own window');
  assert.equal(appShellAddress({ href: 'https://work.example/today/', userAgent: 'Mozilla/5.0 (iPhone) Safari/604.1' }), null, 'a browser');
  // And the shell reads it back: `?open=` names the day's page.
  const opening = new URLSearchParams(appShellAddress({ href: 'https://work.example/today/?v=done', userAgent: app }).slice(1)).get('open');
  assert.deepEqual(hostPageOf(opening, [DAY_PAGE]), { page: '/today/', src: '/today/?v=done' });
  // The page asks before anything else: the language, the sign-in and the day come in the shell's window.
  const js = read('public/js/today.js');
  assert.ok(js.indexOf('appShellAddress({') < js.indexOf('await startPage('));
  assert.match(js, /window\.location\.replace\(toShell\)/);
});

test('the shell opens the day’s page in a window of its own: from a notice, `/?open=`, a link anywhere in it', () => {
  assert.equal(DAY_PAGE, '/today/');
  assert.match(read('server/index.js'), /\n {2}day: '\/today\/',\n/, 'the host’s option is the page the shell opens');
  const pages = [DAY_PAGE, '/calendar/'];
  assert.deepEqual(hostPageOf('/today/', pages), { page: '/today/', src: '/today/' });
  assert.deepEqual(hostPageOf('/today/?v=done', pages), { page: '/today/', src: '/today/?v=done' });
  assert.deepEqual(hostPageOf('/today', pages), { page: '/today/', src: '/today/' });
  assert.deepEqual(hostPageOf('/today/index.html?v=done', pages), { page: '/today/', src: '/today/?v=done' });
  assert.deepEqual(hostPageOf('https://work.example/today/?v=done', pages, 'https://work.example'), { page: '/today/', src: '/today/?v=done' });
  assert.deepEqual(hostPageOf('/calendar/', pages), { page: '/calendar/', src: '/calendar/' });
  assert.equal(hostPageOf('https://elsewhere.example/today/', pages, 'https://work.example'), null, 'another site');
  assert.equal(hostPageOf('/todays/', pages), null);
  assert.equal(hostPageOf('/tasks/?list=3', pages), null, 'a module’s: its window, as before');
  assert.equal(hostPageOf('/today/', ['/calendar/']), null, 'not one of the pages asked');
  assert.equal(placeOf('/today/', ['tasks', 'projects', 'next', 'notes']), null, 'never taken for a module');
  // The shell's own address naming what to open (the kit's link in Settings, a notice with Work closed): that.
  assert.equal(openedBy('/?open=%2Ftoday%2F%3Fv%3Ddone'), '/today/?v=done');
  assert.equal(openedBy('https://work.example/w/?open=%2Ftasks%2F%3Flist%3D3', 'https://work.example'), '/tasks/?list=3');
  assert.equal(openedBy('/?open=https%3A%2F%2Felsewhere.example%2F'), '/?open=https%3A%2F%2Felsewhere.example%2F', 'only a path of the site');
  assert.equal(openedBy('/?open=%2F%2Felsewhere.example%2F'), '/?open=%2F%2Felsewhere.example%2F');
  assert.equal(openedBy('/tasks/?open=%2Ftoday%2F'), '/tasks/?open=%2Ftoday%2F', 'a module’s own query stays its own');
  assert.equal(openedBy('/?w=tasks:list/3'), '/?w=tasks:list/3');
  assert.equal(openedBy('https://elsewhere.example/?open=%2Ftoday%2F', 'https://work.example'), 'https://elsewhere.example/?open=%2Ftoday%2F');

  const work = read('shell/work.js');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  // open(): `/?open=` unwrapped, the host's pages first, in their window; a module's after, closing them.
  assert.ok(body('open').includes("if (typeof target === 'string') target = openedBy(target, window.location.origin);"));
  assert.ok(body('open').indexOf('openedBy(target') < body('open').indexOf('hostPage(target)'));
  assert.match(body('open'), /const page = hostPage\(target\);\s*if \(page\) \{\s*showPage\(page\.page, page\.src\);\s*return true;\s*\}/);
  assert.ok(body('open').indexOf('hostPage(target)') < body('open').indexOf('closePages();'));
  // A notice tapped with Work open, or closed (`/?open=`, read as the page loads: test/shell.test.js).
  assert.match(work, /if \(ev\.data\?\.type === 'notification-open' && typeof ev\.data\.url === 'string'\) notices\.take\(ev\.data\.url\);/);
  assert.match(body('start'), /notices\.ready\(open\);/);
  const start = body('start');
  assert.match(start, /if \(OPENING\) open\(OPENING\);/);
  // A link to it anywhere on the shell's page (Settings' link too), or a framed module going there.
  assert.match(start, /const page = hostPage\(a\.href\);\s*if \(!page\) return;\s*ev\.preventDefault\(\);\s*showPage\(page\.page, page\.src\);/);
  assert.match(body('frameWindow'), /\} else if \(place \|\| hostPage\(where\.href\)\) \{/);
  // Its window: the day's page in a frame, told when it is that page already, with the shell's theme and look.
  assert.match(work, /const dayPage = pageWindow\(\{\s*win: 'today', kind: 'day', iconName: 'sun', title: \(\) => t\('today\.title'\),\s*button: [^\n]+, src: \(\) => DAY_PAGE,\s*\}\);/);
  assert.match(body('goPage'), /frameWin\.dispatchEvent\(new frameWin\.CustomEvent\('cw-open', \{ detail \}\)\)/);
  assert.match(body('openPage'), /for \(const other of pageWindows\) if \(other !== page\) closePage\(other, \{ quick: true \}\);/, 'one at a time');
  assert.ok(body('openPage').includes('copyLook(page.frame);') && body('watchPage').includes('copyLook(frame);'), 'as it opens and each time its page loads');
  assert.match(work, /new MutationObserver\(\(\) => \{\s*for \(const page of pageWindows\) copyLook\(page\.frame\);\s*for \(const name of placed\) copyLook\(wins\.get\(name\)\?\.frame\);\s*\}\)/, 'and when they change');
});

test('in Work’s app, going back never leaves a page’s window: the app is told while one is open, and its back closes it', () => {
  const work = read('shell/work.js');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  // suite-core native.js `panel { open }`: any page's window shown, told when it changes.
  assert.match(work, /import \{ nativeReady, postNative, onNative, markShellWindow, aloneAddress \} from '\.\.\/suite\/native\.js';/);
  assert.match(body('pagesChanged'), /if \(open === panelTold\) return;\s*panelTold = open;\s*postNative\('panel', \{ open \}\);/);
  assert.match(body('openPage'), /page\.shown = true;[\s\S]*?pagesChanged\(\);/, 'as it opens');
  assert.match(body('closePage'), /page\.shown = false;[\s\S]*if \(!quick\) pagesChanged\(\);/, 'as it closes, but for another page taking its place');
  assert.match(body('dropPage'), /shown: false \}\);\s*pagesChanged\(\);/, 'and when the calendar goes with its button');
  // The app's `back` (Android's back while one is open): the window shown closes.
  assert.match(body('start'), /onNative\('back', \(\) => \{\s*const shown = pageWindows\.find\(\(page\) => page\.shown\);\s*if \(shown\) closePage\(shown\);\s*\}\);/);
});

test('on a phone a page’s window takes the whole screen: the bar with its ☰ gives way while one is in sight', () => {
  const work = read('shell/work.js');
  const css = read('shell/shell.css');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  // Marked as it opens, before openPage measures its top; taken off only once none is in sight.
  assert.match(body('pagesChanged'), /const open = pageWindows\.some\(\(page\) => page\.shown\);\s*if \(open\) document\.body\.setAttribute\('data-page-open', ''\);\s*else pageGone\(\);/);
  assert.ok(body('openPage').indexOf('pagesChanged();') < body('openPage').indexOf("'--cw-page-top'"), 'before its top is measured');
  assert.match(body('pageGone'), /if \(pageWindows\.some\(\(page\) => page\.shown \|\| \(page\.node && !page\.node\.hidden\)\)\) return;\s*document\.body\.removeAttribute\('data-page-open'\);/);
  assert.match(body('pageNode'), /new MutationObserver\(pageGone\)\.observe\(node, \{ attributes: true, attributeFilter: \['hidden'\] \}\);/, 'when it is done sinking');
  // Only on a phone (the bar there is the rail): the rail gone, the window up to the status bar's room.
  const phone = css.slice(css.indexOf('@media (max-width: 767.98px)'), css.indexOf('@media (max-width: 359.98px)'));
  assert.match(phone, /body\[data-page-open\] \.cw-shell \{ grid-template-rows: minmax\(0, 1fr\); \}/);
  assert.match(phone, /body\[data-page-open\] \.cw-rail \{ display: none; \}/);
  assert.match(phone, /body\[data-page-open\] \.cw-main \{ padding-top: env\(safe-area-inset-top\); \}/);
  assert.equal(css.split('data-page-open').length - 1, 3, 'nowhere but on a phone');
});

test('the rail has the day’s sun beside the calendar: where the host has the summary, a window grown out of it', () => {
  const work = read('shell/work.js');
  const css = read('shell/shell.css');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  // A link to the day's page with the sun, hidden until the host says it has the summary.
  assert.match(work, /day: el\('a', \{ class: 'cw-rail__button cw-rail__day', hidden: true, 'aria-expanded': 'false', onClick: \(ev\) => pressPage\(ev, dayPage\) \}, icon\('sun'\)\),/);
  assert.match(body('paintPageButtons'), /if \(host\.day\) rail\.day\.setAttribute\('href', host\.day\);\s*rail\.day\.hidden = !host\.day;/);
  assert.match(body('drawRail'), /el\('div', \{ class: 'cw-rail__foot' \}, rail\.key, rail\.day, rail\.calendar, rail\.settings\)/, 'before the calendar, with Croc’s keyhole (hidden but for a waiting key) between');
  assert.match(body('paintRail'), /rail\.day\.title = t\('today\.title'\);\s*rail\.day\.setAttribute\('aria-label', rail\.day\.title\);/, 'named as Settings names the summary');
  // Pressed: its window, or put away when open; the calendar's button the same.
  assert.match(body('pressPage'), /ev\.preventDefault\(\);\s*if \(page\.shown\) closePage\(page\);\s*else showPage\(page\);/);
  assert.match(work, /onClick: \(ev\) => pressPage\(ev, calendar\) \}, icon\('calendar'\)\)/);
  assert.doesNotMatch(work, /pressCalendar|paintCalendar/);
  // It grows out of its button; with none (no summary on the host) a notice still opens it, in place.
  assert.match(work, /button: \(\) => \(rail\.day\.hidden \? null : rail\.day\), src: \(\) => DAY_PAGE,/);
  assert.match(body('openPage'), /if \(button\?\.hidden\) return;/, 'only a hidden button stops it, never a missing one');
  for (const rule of ['::view-transition-group(cw-day)', '::view-transition-image-pair(cw-day)', '::view-transition-new(cw-day)', '[data-cw-day-fade]', '.cw-rail__day[aria-expanded="true"]']) {
    assert.ok(css.includes(rule), rule);
  }
});

test('a page’s window grows out of its button only on a wider screen, once the shell has started; else it rises in place', () => {
  const work = read('shell/work.js');
  const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));
  // Opened from the evening notice in the iPhone app, the summary left Tasks blank under it.
  assert.match(work, /let starting = true;\s*const growsOut = \(\) => !starting && !phone\.matches;/);
  assert.match(body('fadePage'), /const button = growsOut\(\) \? page\.button\(\) : null;\s*if \(!button \|\| !motion\(\)/, 'no view transition on a phone, nor at the start');
  assert.match(body('fadePage'), /fading\.ready\?\.catch\?\.\(\(\) => \{\}\);/, 'a skipped one says nothing');
  assert.match(body('pageFrames'), /const button = phone\.matches \? null : page\.button\(\);\s*if \(!button\) return \[\{ transform: 'translateY\(14px\) scale\(\.985\)'/, 'a phone\'s rises in place, as before the button');
  // The start's own openings (a notice's `/?open=`, those tapped meanwhile) come before it ends.
  const start = body('start');
  assert.ok(start.indexOf('if (OPENING) open(OPENING);') < start.indexOf('starting = false;'));
  assert.ok(start.indexOf('notices.ready(open);') < start.indexOf('starting = false;'));
  // Closed on a phone, the focus is never left in the window going (its button is out of sight).
  assert.match(body('closePage'), /if \(button\?\.getClientRects\(\)\.length\) button\.focus\(\{ preventScroll: true \}\);\s*else document\.activeElement\?\.blur\?\.\(\);/);
});

test('the day’s page put away asks nothing on each change: it notes them, and asks once when it shows again', () => {
  const js = read('public/js/today.js');
  // The block it shares with the calendar (page-fresh.js, tested in page-fresh.test.js): past midnight, the new day.
  assert.match(js, /const fresh = stayFresh\(\{\s*refresh: \(\) => load\(\{ quiet: true \}\),\s*modules,\s*newDay: \(\) => Boolean\(state\.askedOn\) && state\.askedOn !== todayOf\(\),/);
  // Opened again by the shell (a notice): the view asked, and the day again.
  assert.match(js, /window\.addEventListener\('cw-open', \(ev\) => \{[\s\S]*?detail\.handled = true;[\s\S]*?setView\(viewOf\(search\)\);[\s\S]*?load\(\{ quiet: true \}\);/);
  // Its rows open in Work's windows, as the calendar's do: the shell's address, caught by its window.
  assert.match(js, /return place \? `\.\.\/\$\{shell\.encodeWindows\(\[place\]\)\}` : item\.url \|\| null;/);
  // One question for both views: switching asks nothing.
  assert.equal((js.match(/api\.get\('\.\.\/api\/day'\)/g) || []).length, 1);
});

test('the day’s texts are in every language, every key the page uses', () => {
  const js = read('public/js/today.js') + read('shell/work.js');
  const used = new Set([...js.matchAll(/t\('(today\.[\w.]+)'/g)].map((m) => m[1]));
  for (const view of VIEWS) used.add(`today.view.${view}`);
  for (const kind of ['completed', 'logged', 'written']) used.add(`today.count.${kind}`);
  assert.ok(used.size > 20, 'the page’s keys');
  const english = JSON.parse(read('public/i18n/en.json'));
  const own = Object.keys(english).filter((key) => key.startsWith('today.'));
  assert.deepEqual(own.filter((key) => !used.has(key)), [], 'no key left unused');
  for (const lang of LANGS) {
    const catalog = JSON.parse(read(`public/i18n/${lang}.json`));
    for (const key of used) assert.ok(catalog[key], `${lang}: ${key}`);
    for (const key of own) assert.equal(typeof catalog[key], typeof english[key], `${lang}: ${key} as English has it`);
  }
  const es = JSON.parse(read('public/i18n/es.json'));
  assert.equal(es['today.view.plan'], 'Para hoy');
  assert.equal(es['today.view.done'], 'Hecho hoy');
  assert.equal(es['today.section.overdue'], 'Arrastrado');
  assert.equal(es['today.section.today'], 'Hoy');
});

/* --------------------------------- the server --------------------------------- */

test('with suite-core’s daily summary: GET /api/day for whoever signed in, and the shell may frame the day’s page', async (t) => {
  const { startApp, client } = await import('../server/suite/tools/test-kit.mjs');
  const app = await startApp(path.join(ROOT, 'server', 'index.js'), {
    prefix: 'work-day-',
    env: { ADMIN_USER: 'admin', ADMIN_PASSWORD: 'work-test-password', MODULES: '' },
  });
  t.after(app.stop);
  if (app.down) throw new Error(`Cronum Work did not start: ${app.down}\n${app.log}`);
  const { base } = app;
  assert.equal((await fetch(`${base}/api/day`)).status, 401, 'only for whoever signed in');
  const as = client(base, { cookieName: 'work_sid', headers: { Origin: base } });
  assert.equal((await as('POST', '/api/auth/login', { username: 'admin', password: 'work-test-password' })).status, 200);
  const { status, data } = await as('GET', '/api/day');
  assert.equal(status, 200, JSON.stringify(data));
  assert.match(data.date, /^\d{4}-\d{2}-\d{2}$/);
  for (const list of ['modules', 'overdue', 'today', 'done']) assert.ok(Array.isArray(data[list]), list);
  for (const m of data.modules) assert.ok(m.mount && m.name, JSON.stringify(m));
  for (const item of [...data.overdue, ...data.today, ...data.done]) {
    assert.ok(data.modules.some((m) => m.mount === item.module), `${item.module}: one of the modules listed`);
    assert.ok(item.url.startsWith(`/${item.module}/`), `${item.url}: under its module`);
  }
  assert.equal((await as('GET', '/api/day?date=2026-11-04')).data.date, '2026-11-04', 'another day, asked');
  // With Tasks' part of the summary: a task of yesterday carried over, one finished today, and how
  // the page writes them (today-layout.js): one day late, «1 task» done.
  if (fs.readFileSync(path.join(ROOT, 'modules', 'tasks', 'server', 'module.js'), 'utf8').includes('day: {')) {
    const list = (await as('POST', '/tasks/api/lists', { name: 'Home' })).data;
    const yesterday = new Date(Date.parse(`${data.date}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
    const late = (await as('POST', `/tasks/api/lists/${list.id}/tasks`, { title: 'Pay the rent', due_date: yesterday })).data;
    const bread = (await as('POST', `/tasks/api/lists/${list.id}/tasks`, { title: 'Buy bread' })).data;
    assert.equal((await as('PATCH', `/tasks/api/tasks/${bread.id}`, { done: true })).status, 200);
    const now = (await as('GET', '/api/day')).data;
    const carried = now.overdue.find((item) => item.title === 'Pay the rent');
    assert.ok(carried, JSON.stringify(now.overdue));
    assert.equal(carried.module, 'tasks');
    assert.equal(daysLate(carried.date, now.date), 1);
    assert.ok(placeOf(carried.url, ['tasks'])?.route.includes(String(late.id)), `${carried.url}: opens the task in its window`);
    const finished = now.done.find((item) => item.title === 'Buy bread');
    assert.ok(finished && finished.kind === 'completed', JSON.stringify(now.done));
    assert.deepEqual(doneCounts(now.done, now.modules).find((c) => c.kind === 'completed')?.n >= 1, true);
    assert.ok(byModule(now.overdue, now.modules).some((g) => g.module.mount === 'tasks' && g.module.color && g.module.icon));
  }
  // The shell opens it in a frame of its window: the host's own pages may frame it, nobody else.
  const page = await fetch(`${base}/today/`);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.match(page.headers.get('content-security-policy') || '', /frame-ancestors 'self'/);
});
