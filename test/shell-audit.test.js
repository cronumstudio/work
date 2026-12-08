/**
 * Fixes in the shell's start, windows, signing out and phone behaviour, read in the code as the browser
 * gets it: what can't be driven from node is checked where it is written. What is pure (fresh.js,
 * live-hub.js, places.js) is driven in its own tests.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const work = read('shell/work.js');
const css = read('shell/shell.css');
const body = (name) => work.slice(work.indexOf(`function ${name}(`), work.indexOf('\n}\n', work.indexOf(`function ${name}(`)));

test('the windows a narrow start shows are the ones windows.js placed, not every one of the layout asked', () => {
  assert.match(body('start'), /windows\.set\(layout\);\s*\/\/[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*for \(const module of visibleOf\(windows\.layout\)\) windowOf\(module\);/);
  assert.doesNotMatch(body('start'), /for \(const module of visibleOf\(layout\)\) windowOf\(module\);/);
});

test('a module turned off while it mounted is unmounted by its window, which its name no longer finds', () => {
  assert.match(body('mountWindow'), /if \(win\.evicted\) unmountWindow\(win\);/);
  assert.match(work, /function unmountWindow\(win\) \{\n\s+if \(!win\) return;/);
  assert.match(work, /onEvict: \(module\) => unmountWindow\(wins\.get\(module\)\),/);
});

test('code loaded late asks first whether newer code has the page: a module’s Settings, and every module through its ctx', () => {
  assert.match(body('moduleSettings'), /^function moduleSettings\([^)]*\) \{\n\s+if \(laterCode\(\)\) return;/);
  // The contract for the modules: `if (ctx.lateCode?.()) return;` before a late import().
  assert.match(body('lateCode'), /if \(!newCode\.stale\(\)\) return false;\s*updates\?\.check\(\{ announce: true \}\);\s*return true;/);
  assert.match(body('contextOf'), /\n\s+lateCode,\n/);
  // No mount gives Settings of its own.
  assert.doesNotMatch(work, /handle\?\.settings/);
});

test('a phone’s keyboard: the shell fits the page to what it leaves, and a sheet rides on it from the kit', () => {
  assert.match(work, /import \{ fitToKeyboard \} from '\.\.\/suite\/keyboard\.js';/);
  assert.match(body('start'), /\n\s+fitToKeyboard\(\);\n/);
  assert.match(css, /:root\[data-kit-keyboard\] \.cw-shell \{ top: var\(--kit-view-top\); bottom: auto; height: var\(--kit-view-h\); \}/);
  // The choreography is the kit's (keyboard.js rideKeyboard, formDialog `typing`): none of it here.
  assert.doesNotMatch(work, /function rideKeyboard|KEYBOARD_MIN|focusOnTap/);
  assert.doesNotMatch(css, /data-riding/);
});

test('beside an iPhone’s notch, the rail’s buttons and the windows keep clear of it', () => {
  assert.match(css, /grid-template-columns: calc\(64px \+ env\(safe-area-inset-left\)\) minmax\(0, 1fr\);/);
  assert.match(css, /\.cw-rail \{[^}]*padding: 12px 0 calc\(12px \+ env\(safe-area-inset-bottom\)\) env\(safe-area-inset-left\);/);
  assert.match(css, /\.cw-main \{[^}]*padding-inline-end: env\(safe-area-inset-right\);/);
  assert.match(css, /padding: calc\(4px \+ env\(safe-area-inset-top\)\) calc\(12px \+ env\(safe-area-inset-right\)\) 4px calc\(12px \+ env\(safe-area-inset-left\)\);/, 'the phone’s bar too');
  // Leftovers from before the shell: a token nobody defines, the modules' own rail.
  assert.doesNotMatch(css, /--kit-surface|\.kit-rail/);
});

test('Back closes a page’s window as its × does, and the address waits for its entry to go', () => {
  assert.match(work, /import \{[^}]*backLayer, afterBackLayers \} from '\.\.\/suite\/ui\.js';/);
  assert.match(body('openPage'), /page\.layer = backLayer\(\(\) => \{ closePage\(page, \{ back: true \}\); \}\);/);
  assert.match(body('closePage'), /if \(!back\) page\.layer\?\.close\(\);\s*page\.layer = null;/);
  assert.match(body('dropPage'), /page\.layer\?\.close\(\);/);
  assert.match(body('mirror'), /afterBackLayers\(\(\) => \{[\s\S]*if \(push\) window\.history\.pushState\(null, '', url\);[\s\S]*replaceState\(window\.history\.state\?\.kitLayer \? window\.history\.state : null, '', url\)/);
});

test('a step of the history that is a layer’s (Settings, a page’s window) leaves the windows alone, whichever listener is heard first', () => {
  assert.ok(body('layerStep').includes("const layers = window[Symbol.for('cronum.backLayers')];\n  return Boolean(layers?.backing || layers?.open?.length);"));
  assert.match(work, /window\.addEventListener\('popstate', \(\) => \{\s*if \(layerStep\(\)\) return;\s*closePages\(\);\s*restore\(/);
  // The registry is the kit's: the same key, the same fields.
  const ui = read('server/suite/web/ui.js');
  assert.ok(ui.includes("const key = Symbol.for('cronum.backLayers');"));
  assert.ok(ui.includes('const layers = { open: [], backing: 0,'));
});

test('a module’s page loaded in the shell’s window comes back to it; its own «on its own» asks for it alone', () => {
  assert.match(body('start'), /\n\s+markShellWindow\(\);\n/);
  assert.match(body('failed'), /href: aloneAddress\(`\/\$\{module\}\/\$\{win\.route\}`\), target: '_top'/);
});

test('opened again with Work open, the launch goes to its window in this one', () => {
  const start = body('start');
  assert.match(start, /window\.launchQueue\?\.setConsumer\?\.\(\(params\) => \{/);
  assert.match(start, /const first = url === launched;\s*launched = null;\s*if \(first\) return;/, 'not the launch that opened the page');
  assert.match(start, /open\(at\.pathname \+ at\.search \+ at\.hash\);/);
});

test('a start that failed tries again by itself, later each time, and with the signal', () => {
  assert.match(work, /start\(\)\.catch\(\(err\) => \{[\s\S]*?startAgainSoon\(\);\n\}\);/);
  const again = body('startAgainSoon');
  assert.match(again, /window\.addEventListener\('online', again, \{ once: true \}\);/);
  assert.match(again, /START_AGAIN_MS\[Math\.min\(tries, START_AGAIN_MS\.length - 1\)\]/);
  assert.match(work, /const START_AGAIN_MS = \[5000, 10000, 20000, 40000, 60000\];/);
  assert.match(body('start'), /sessionStorage\.removeItem\(START_AGAIN_KEY\)/, 'a start that worked forgets the waits');
});

test('the language: the person’s own over this browser’s, the pages over and on the desk read it anew', () => {
  assert.match(body('followLanguage'), /const lang = person\?\.prefs\?\.lang;[\s\S]*lang === 'auto'[\s\S]*await language\.set\(lang\);/);
  assert.match(body('afterCheck'), /followLanguage\(user\);/);
  assert.match(work, /const frames = \[\.\.\.\[\.\.\.placed\]\.map\(\(name\) => wins\.get\(name\)\?\.frame\), \.\.\.pageWindows\.map\(\(page\) => page\.frame\)\];/);
  const lang = read('public/js/page-language.js');
  assert.match(lang, /return loadLanguage\(shellLanguage\(\) \?\? savedLanguage\(\), \{ remember: false \}\);/, 'never the browser’s written over the choice');
  // The three pages start through page-start.js: this device's language first, then who it is,
  // then the person's own; none of them speaks a language of its own.
  const start = read('public/js/page-start.js');
  const startPage = start.slice(start.indexOf('export async function startPage('), start.indexOf('\n}\n', start.indexOf('export async function startPage(')));
  const [first, asked, theirs] = ['await speakFirst();', "api.get('/api/auth/me')", 'await speakAs(user);'].map((step) => startPage.indexOf(step));
  assert.ok(first > 0 && first < asked && asked < theirs, 'first this device’s language, then who it is, then theirs');
  assert.doesNotMatch(startPage, /loadLanguage\(/);
  for (const file of ['public/js/calendar.js', 'public/js/today.js', 'public/js/home.js']) {
    const js = read(file);
    assert.doesNotMatch(js, /loadLanguage\(|speakFirst|speakAs/, file);
    assert.match(js, /await startPage\(\{ app: APP/, file);
  }
});

test('the calendar and the day: a 5xx is no signal, and a start that failed says so, with a way to try again that comes by itself', () => {
  // No signal, or a 5xx: the start of a page that keeps what it showed (page-start.js, given its copies).
  assert.match(read('public/js/page-start.js'), /if \(copies && \(err instanceof Offline \|\| err\?\.status >= 500\)\) offline = true;/);
  for (const [file, retry] of [['public/js/calendar.js', 'calendar.retry'], ['public/js/today.js', 'today.retry']]) {
    const js = read(file);
    assert.match(js, new RegExp(`const user = await startPage\\(\\{ app: APP, copies, retry: '${retry.replace('.', '\\.')}' \\}\\);\\s*if \\(!user\\) return;`), file);
    assert.match(js, new RegExp(`start\\(\\)\\.catch\\(\\(err\\) => \\{[\\s\\S]*action: \\{ label: t\\('${retry.replace('.', '\\.')}'\\), onClick: again \\}[\\s\\S]*whenBack\\(again\\);\\n\\}\\);`), file);
  }
});

test('the shell at / has the iPhone’s icons, as the home had them', () => {
  const html = read('shell/index.html');
  for (const size of [180, 167, 152]) {
    assert.match(html, new RegExp(`<link rel="apple-touch-icon" sizes="${size}x${size}" href="/icons/apple-touch-${size}\\.png\\?v=2">`));
    assert.ok(fs.existsSync(path.join(ROOT, `public/icons/apple-touch-${size}.png`)));
  }
});

test('Work’s badge: only the glyph, white on nothing, 96 px', () => {
  const png = fs.readFileSync(path.join(ROOT, 'public/icons/badge-96.png'));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 96);
  assert.equal(png.readUInt32BE(20), 96);
  assert.equal(png[25], 6, 'RGBA: with its transparency');
  assert.match(read('server/index.js'), /worker: \{ icon: '\/icons\/icon-192\.png', badge: '\/icons\/badge-96\.png' \},/);
});

test('the calendar and the home follow the look as the day does: a type size or corner of their own only with its Clean rule', () => {
  for (const file of ['public/css/calendar.css', 'public/css/home.css']) {
    const sheet = read(file);
    // A size of type, or a corner that isn't a circle or a pill, written as a number alone: only
    // the Cronum look's, off its scale (suite-core web-kit.md rule 24), with the rule right after
    // giving the Clean look the look's own.
    const fixed = [...sheet.matchAll(/(?:font-size:\s*|font:\s*\d+\s+)(\d+(?:\.\d+)?px)|border-radius:\s*(\d+(?:\.\d+)?px)/g)]
      .filter((m) => !/^(999|3)px$/.test(m[2] || ''))
      .filter((m) => {
        const open = sheet.lastIndexOf('{', m.index);
        const from = Math.max(sheet.lastIndexOf('}', open) + 1, sheet.lastIndexOf('*/', open) + 2, sheet.lastIndexOf('{', open - 1) + 1);
        const selector = sheet.slice(from, open).trim();
        const after = sheet.slice(sheet.indexOf('}', m.index) + 1).trimStart();
        const clean = `:where(:root[data-look="clean"]) ${selector} {`;
        const rule = after.startsWith(clean) ? after.slice(clean.length, after.indexOf('}')) : '';
        return !(m[2] ? /border-radius:\s*var\(--look-r-/ : /font-size:\s*var\(--look-/).test(rule);
      });
    assert.deepEqual(fixed.map((m) => m[0]), [], file);
    assert.doesNotMatch(sheet, /:root\[data-app="work"\]/, `${file}: Work's accent is the kit's (tokens.css)`);
  }
});
