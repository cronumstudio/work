/**
 * The first start's tour (public/js/home-tour.js): what it decides as plain data (tour-layout.js),
 * its words in every language, and the place the home and the server give it.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withShell } from '../server/shell.js';
import { cards, swipe, STEPS, PLACES, CROC, FACES, SWIPE_PX } from '../public/js/tour-layout.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const LANGS = ['en', 'es', 'fr', 'de', 'it'];

/** The modules as GET /api/modules names them, in the order given, each in use or not. */
const modules = (order, ...active) => order.map((mount) => ({ mount, name: mount[0].toUpperCase() + mount.slice(1), active: active.includes(mount) }));
const ORDER = ['tasks', 'notes', 'projects', 'next'];
const ALL = modules(ORDER, ...ORDER);

test('the first start is four steps, and the tour is a card for each one after choosing the modules', () => {
  assert.deepEqual([...STEPS], ['modules', 'connect', 'empty', 'ask']);
  const deck = cards({ modules: ALL });
  assert.deepEqual(deck.map((card) => [card.id, card.n]), [['connect', 2], ['empty', 3], ['ask', 4]], 'each says which step it is');
  for (const card of deck) assert.deepEqual([card.title, card.text], [`home.tour.${card.id}.title`, `home.tour.${card.id}.text`]);
  const [connect, empty, ask] = deck;
  assert.deepEqual(connect.modules, ORDER, 'Work is drawn over the modules chosen');
  assert.deepEqual(empty.places[0], { mount: 'tasks', goes: 'home.tour.empty.tasks.goes', thought: 'home.tour.empty.tasks.thought' });
  assert.deepEqual(empty.places.map((place) => place.mount), ORDER, 'a place for each, and a thought that goes there');
  assert.deepEqual(ask.asks, ORDER.map((mount) => ({ mount, say: `home.tour.ask.${mount}` })), 'and something to ask for each');
});

test('the cards speak only of the modules chosen, in their order; with none of them, there is no tour', () => {
  const mounts = (input) => cards(input).map((card) => card.places?.map((place) => place.mount) ?? card.asks?.map((ask) => ask.mount) ?? card.modules);
  assert.deepEqual(mounts({ modules: modules(ORDER, 'next', 'notes') }), [['notes', 'next'], ['notes', 'next'], ['notes', 'next']]);
  assert.deepEqual(mounts({ modules: modules(['next', 'tasks', 'notes', 'projects'], 'tasks', 'next') })[1], ['next', 'tasks'], 'as they are ordered');
  assert.deepEqual(mounts({ modules: modules(ORDER, 'projects') }), [['projects'], ['projects'], ['projects']], 'one module, the three steps still');
  // A module that isn't one of the four (the games, a module of another install) has no words in the cards.
  const withOthers = [...modules(ORDER, 'tasks'), { mount: 'croc', name: 'Croc', active: true }, { mount: 'constructor', name: 'Odd', active: true }];
  assert.deepEqual(mounts({ modules: withOthers }), [['tasks'], ['tasks'], ['tasks']]);
  assert.deepEqual([...PLACES], ORDER);
  // And whoever uses none of the four has nothing to be told.
  assert.deepEqual(cards({ modules: [{ mount: 'croc', name: 'Croc', active: true }] }), []);
  assert.deepEqual(cards({ modules: modules(ORDER) }), []);
  assert.deepEqual(cards({ modules: [] }), []);
});

test('Croc is in the card that empties a head only where his module is, with his two faces by name', () => {
  const emptyOf = (input) => cards(input).find((card) => card.id === 'empty');
  assert.equal(emptyOf({ modules: ALL }).faces, null, 'a copy of Work without Croc: the card without him');
  // Used or not: he is there because the module is, not because its games are played.
  for (const active of [true, false]) {
    assert.deepEqual(emptyOf({ modules: [...ALL, { mount: CROC, name: 'Croc', active }] }).faces, FACES);
  }
  assert.deepEqual(Object.keys(FACES), ['before', 'after']);
  for (const src of Object.values(FACES)) assert.match(src, /^\/croc\/tour\/[a-z]+\.svg$/, 'his module\'s own pictures, never drawn here');
  assert.notEqual(FACES.before, FACES.after);
  // His drawing is his module's, which isn't open source: nothing of it in this repository.
  assert.doesNotMatch(read('public/js/home-tour.js') + read('public/css/home.css'), /#6CAD57|#3F7D3F/i, 'not even his greens');
});

test('a swipe goes on or back; a short move, or one mostly up or down, goes nowhere', () => {
  assert.equal(swipe(-SWIPE_PX, 0), 1, 'to the left: the next card');
  assert.equal(swipe(SWIPE_PX, 10), -1, 'to the right: the one before');
  assert.equal(swipe(-(SWIPE_PX - 1), 0), 0);
  assert.equal(swipe(-60, 40), 0, 'the page moving up or down is not a swipe');
  assert.equal(swipe(0, 0), 0);
});

test('the tour’s words are in every language, short enough to read at a glance', () => {
  const tourJs = read('public/js/home-tour.js');
  const deck = cards({ modules: ALL });
  const titles = deck.map((card) => card.title);
  const lines = deck.map((card) => card.text);
  const [, empty, ask] = deck;
  const places = empty.places.flatMap((place) => [place.goes, place.thought]);
  const asked = ask.asks.map((one) => one.say);
  // And what the page itself says: its buttons, where it is among the steps, and the assistant's name.
  const own = [...new Set([...tourJs.matchAll(/\bt\('([\w.]+)'/g)].map((m) => m[1])), 'home.tour.again'];
  for (const key of ['home.tour.next', 'home.tour.toConnect', 'home.tour.skip', 'home.tour.step', 'home.ai.done', 'kit.ai.title', 'kit.back']) {
    assert.ok(own.includes(key), `${key} is one of them`);
  }
  const named = { 'home.tour.step': ['n', 'total'], 'home.ai.done': ['app'] };
  for (const lang of LANGS) {
    const work = JSON.parse(read(`public/i18n/${lang}.json`));
    const kit = JSON.parse(read(`server/suite/i18n/${lang}.json`));
    const textOf = (key) => work[key] ?? kit[key];
    const all = [...titles, ...lines, ...places, ...asked, ...own];
    for (const key of all) {
      const text = textOf(key);
      assert.equal(typeof text, 'string', `${lang}: ${key}`);
      assert.ok(text.trim(), `${lang}: ${key} says something`);
      assert.deepEqual([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), [...(named[key] ?? [])].sort(), `${lang}: ${key} names what the page gives it`);
    }
    const within = (keys, most) => { for (const key of keys) assert.ok([...textOf(key)].length <= most, `${lang}: ${key} is ${[...textOf(key)].length} characters, over ${most}`); };
    within(titles, 32);
    within(lines, 100);
    // A place's line and a thought sit beside an icon on a phone 320 px wide; what is asked, in a bubble.
    within(places, 22);
    within(asked, 34);
    // No text of the tour is left behind in a catalog: every `home.tour.*` there is one the tour reads.
    const reads = new Set(all);
    assert.deepEqual(Object.keys(work).filter((key) => key.startsWith('home.tour.') && !reads.has(key)), [], `${lang}: texts nobody reads`);
  }
});

test('the home shows it the first time, before the AI agent, and again at /?tour', () => {
  const home = read('public/js/home.js');
  assert.match(home, /import \{ tour, trail \} from '\.\/home-tour\.js';/);
  // The first time only, once the modules are chosen, and never by whether the home asked anything before it;
  // then what came before it.
  assert.match(home, /const onward = \(\) => \{\s*if \(!chosen && inUse\(answer\.modules\)\) tour\(\{ modules: answer\.modules, brand: APP, brandRow: brand, more: Boolean\(host\?\.aiInstruction\), onward: enter \}\);\s*else enter\(\);/);
  assert.match(home, /const enter = \(\) => \{\s*if \(!chosen && host\?\.aiInstruction\) connect\(/);
  assert.doesNotMatch(read('public/js/home-tour.js') + read('public/js/tour-layout.js'), /first_questions|firstQuestions/, 'the tour knows nothing of the home’s questions');
  // Choosing the modules is the first step, and the page says so the first time (not when they are changed later).
  assert.match(home, /brand\(\),\s*\/\/[^\n]*\n\s*chosen \? null : trail\(1\),/);
  // Again, for whoever has an account already: asked for by its address, and linked where the modules are chosen.
  assert.match(home, /const again = query\.has\('tour'\) && !\(launched && !document\.referrer\);/, 'not an app that kept that address as its start');
  assert.match(home, /if \(known && !again\) \{\s*window\.location\.replace\(known\);/);
  assert.match(home, /if \(again && answer\.chosen && inUse\(answer\.modules\)\) \{\s*tour\(\{[^}]*onward: \(\) => window\.location\.assign\(SHELL\) \}\);\s*return;/);
  assert.match(home, /chosen \? el\('a', \{[^}]*href: '\/\?tour', text: t\('home\.tour\.again'\) \}\) : null/);
  // And the server gives `/?tour` to the home, as it gives it `/?modules`: without it the shell answers.
  assert.ok(withShell({}).pages[0].root.except.includes('tour'));
});

test('the tour: a picture for every card, a Skip, and no page of the history', () => {
  const js = read('public/js/home-tour.js');
  // Every card has its picture.
  for (const card of cards({ modules: ALL })) assert.match(js, new RegExp(`\\n  ${card.id}\\(card`), `${card.id} is drawn`);
  assert.match(js, /class: 'work-tour__pic', 'aria-hidden': 'true'/, 'the title and the line beside a picture say it all');
  assert.match(js, /'aria-live': 'polite'/, 'a new card is read');
  // Where someone is among the steps, said to whoever can't see it.
  assert.match(js, /export function trail\(n\) \{\s*return el\('div', \{ class: 'work-tour__trail', role: 'img', 'aria-label': t\('home\.tour\.step', \{ n, total: STEPS\.length \}\) \}/);
  assert.match(js, /text: t\('home\.tour\.skip'\), onClick: \(\) => leave\(\)/);
  assert.doesNotMatch(js, /pushState|replaceState|popstate/, 'the AI agent’s pages keep the history to themselves');
  assert.match(js, /function leave\(\) \{\s*rest\(\);\s*document\.removeEventListener\('keydown', keys\);\s*onward\(\);/, 'leaving stops the picture and gives the keys back');
  assert.match(js, /ev\.pointerType !== 'mouse'/, 'a mouse dragging selects the words');
  assert.match(js, /if \(!deck\.length\) \{\s*onward\(\);\s*return;/, 'no card to show: straight on');
  // The first card is there with the page: only a card asked for comes in from a side.
  assert.match(js, /if \(i === from\) return;\s*stage\.dataset\.from = i < from \? 'back' : 'next';/);
  // The last card leads to where connecting is done, when that page follows.
  assert.match(js, /more \? t\('home\.tour\.toConnect'\) : t\('home\.ai\.done', \{ app: brand\.name \}\)/);
  // What a picture keeps doing stops when another card comes, and never starts with reduced motion.
  assert.match(js, /rest\(\);\s*const drawn = PICTURES\[card\.id\]\(card, \{ byMount, brand \}\);/);
  assert.match(js, /if \(drawn\.every && !still\.matches\) timer = setInterval\(drawn\.every\[1\], drawn\.every\[0\]\);/);
  // The assistants are the kit's, with their own marks: whichever Work connects to.
  assert.match(js, /import \{ AGENTS, agentMark \} from '\.\.\/suite\/agents\.js';/);
  // Where a thought flies is measured up to the picture through every box on the way: Chrome takes a place
  // that is moving for the box its icon is placed in, and measured from there every thought flew to one corner.
  assert.match(js, /for \(let box = node; box && box !== scene; box = box\.offsetParent\) \{\s*x \+= box\.offsetLeft;\s*y \+= box\.offsetTop;/);
  assert.doesNotMatch(js, /getBoundingClientRect/, 'never from where things are while they move');
  // And nothing of that picture moves until it is measured: a thought already started is painted flying where
  // it was told then (nowhere), whatever it is told after. Measured again, it all starts again.
  assert.match(js, /const placed = \(\) => \{\s*scene\.removeAttribute\('data-ready'\);\s*thoughts\.forEach\([\s\S]*?\}\);\s*scene\.setAttribute\('data-ready', ''\);\s*\};/);
  assert.match(read('public/css/home.css'), /\.work-tour__empty:not\(\[data-ready\]\) \* \{ animation: none; \}/);
  // A Croc from before he had his faces: the card goes on without him.
  assert.equal([...js.matchAll(/onError: gone/g)].length, 2, 'either face failing');
  assert.match(js, /const gone = \(\) => \{\s*if \(!croc\.isConnected\) return;\s*croc\.remove\(\);\s*scene\.removeAttribute\('data-croc'\);\s*placed\(\);/);

  // Every class a picture is drawn with has its rule: a name mistyped would draw nothing, in silence.
  const sheet = read('public/css/home.css');
  const classes = new Set([...js.matchAll(/work-tour__[\w-]+/g)].map((m) => m[0]));
  assert.ok(classes.size > 20);
  for (const name of classes) assert.ok(sheet.includes(`.${name}`), `${name} has a rule in home.css`);
  // And none is left in the sheet that the page no longer draws.
  for (const name of new Set([...sheet.matchAll(/\.(work-tour__[\w-]+)/g)].map((m) => m[1]))) assert.ok(classes.has(name), `${name} is drawn by the page`);
  // The sheet moves the cards sideways only by a swipe, and keeps the button in sight on a short screen.
  assert.match(sheet, /\.work-home--tour \{[^}]*touch-action: pan-y;/);
  assert.match(sheet, /\.work-home--tour \.work-home__end \{\s*position: sticky; inset-block-end: 0;/);
  // So does the step before the cards, choosing the modules: its button alone, the line under it after.
  assert.match(sheet, /\.work-home--choose \.work-home__end \{\s*position: sticky; inset-block-end: 0;/);
  const home = read('public/js/home.js');
  assert.match(home, /el\('main', \{ class: 'work-home work-home--choose' \}/);
  assert.match(home, /el\('div', \{ class: 'work-home__end' \}, cta\),\s*el\('div', \{ class: 'work-home__after' \}/);
  // What moves ends as it stands without moving, which is all that reduced motion shows: the thoughts and what
  // travels the line are not there, and Croc's first face neither.
  assert.match(sheet, /\.work-tour__thought \{[^}]*\bopacity: 0; animation: work-tour-thought/);
  assert.match(sheet, /\.work-tour__pulse \{[^}]*\bopacity: 0; animation: work-tour-pulse/);
  assert.match(sheet, /\.work-tour__face--before \{ opacity: 0; animation: work-tour-before/);
  // And every animation named has its keyframes.
  const named = new Set([...sheet.matchAll(/animation(?:-name)?: (work-tour-[\w-]+)/g)].map((m) => m[1]));
  for (const name of named) assert.ok(sheet.includes(`@keyframes ${name} `), `@keyframes ${name}`);
  for (const [, name] of sheet.matchAll(/@keyframes (work-tour-[\w-]+) /g)) assert.ok(named.has(name), `${name} is played`);
});
