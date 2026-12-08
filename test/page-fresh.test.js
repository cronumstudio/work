/**
 * How the calendar and the day stay fresh (public/js/page-fresh.js, the block both pages share):
 * a module's change through the shell's live channel asks again, once for changes close together;
 * put away, it only notes it and asks once when shown again; left open past midnight, the new day
 * the next time it is in sight; on its own page, whenever it is back in sight.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stayFresh } from '../public/js/page-fresh.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

/** A page in Work's window (`framed`), with the shell's live channel, or on its own. */
function page({ framed = true } = {}) {
  const subscribed = [];
  const live = {
    subscribe: (mount, handlers) => {
      const sub = { mount, handlers, stopped: false, stop() { this.stopped = true; } };
      subscribed.push(sub);
      return sub;
    },
  };
  const parentDoc = { registry: { live } };
  const win = new EventTarget();
  win.parent = framed ? { document: parentDoc } : win;
  win.frameElement = framed ? { away: false, closest() { return this.away ? {} : null; } } : null;
  const doc = new EventTarget();
  doc.visibilityState = 'visible';
  return { win, doc, subscribed, registry: (d) => d?.registry ?? null };
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

test('a change heard asks again once for changes close together; put away, once it shows again', async () => {
  const { win, doc, subscribed, registry } = page();
  let asked = 0;
  const fresh = stayFresh({ refresh: () => { asked += 1; }, modules: () => [{ mount: 'tasks' }, { mount: 'notes' }], registry, delay: 5, win, doc });
  assert.ok(fresh.hub, 'the shell’s live channel');
  fresh.listen();
  fresh.listen();
  assert.deepEqual(subscribed.map((s) => s.mount), ['tasks', 'notes'], 'each module once');
  subscribed[0].handlers.onChange();
  subscribed[1].handlers.onResync();
  await pause(20);
  assert.equal(asked, 1, 'changes close together: one question');

  win.frameElement.away = true;
  subscribed[0].handlers.onChange();
  subscribed[0].handlers.onChange();
  await pause(20);
  assert.equal(asked, 1, 'put away: nothing asked');
  win.frameElement.away = false;
  win.dispatchEvent(new Event('cw-shown'));
  await pause(20);
  assert.equal(asked, 2, 'shown again: what it missed, once');
  win.dispatchEvent(new Event('cw-shown'));
  doc.dispatchEvent(new Event('visibilitychange'));
  await pause(20);
  assert.equal(asked, 2, 'nothing missed: nothing again');

  win.dispatchEvent(new Event('pagehide'));
  assert.ok(subscribed.every((s) => s.stopped), 'gone: nothing left subscribed');
});

test('left open past midnight: the new day the next time it is in sight, missed or not', async () => {
  const { win, doc, registry } = page();
  let asked = 0;
  let day = '2026-11-12';
  const drawn = '2026-11-12';
  stayFresh({ refresh: () => { asked += 1; }, modules: () => [], newDay: () => day !== drawn, registry, delay: 5, win, doc });
  win.dispatchEvent(new Event('cw-shown'));
  assert.equal(asked, 0, 'the same day, nothing missed: nothing');
  day = '2026-11-13';
  win.dispatchEvent(new Event('cw-shown'));
  assert.equal(asked, 1, 'shown in the shell the day after: asked at once');
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(asked, 2, 'the app back in sight the day after: asked too');
});

test('on its own page: asked again whenever it is back in sight', async () => {
  const { win, doc, registry } = page({ framed: false });
  let asked = 0;
  const fresh = stayFresh({ refresh: () => { asked += 1; }, modules: () => [{ mount: 'tasks' }], registry, delay: 5, win, doc });
  assert.equal(fresh.hub, null);
  fresh.listen();
  doc.visibilityState = 'hidden';
  doc.dispatchEvent(new Event('visibilitychange'));
  await pause(20);
  assert.equal(asked, 0);
  doc.visibilityState = 'visible';
  doc.dispatchEvent(new Event('visibilitychange'));
  await pause(20);
  assert.equal(asked, 1);
});

test('the calendar moves today on past midnight: let, and checked before every refresh', () => {
  const cal = read('public/js/calendar.js');
  assert.match(cal, /let today = todayOf\(\);/);
  assert.doesNotMatch(cal, /const today = todayOf\(\);/);
  assert.match(cal, /function newDay\(\) \{\s*const now = todayOf\(\);\s*if \(now === today\) return false;\s*today = now;/);
  assert.match(cal, /function refresh\(\) \{\s*newDay\(\);/);
  // Both pages share the block; neither keeps a copy of its own.
  for (const file of ['public/js/calendar.js', 'public/js/today.js']) {
    const js = read(file);
    assert.match(js, /^import \{ stayFresh \} from '\.\/page-fresh\.js';$/m, file);
    assert.doesNotMatch(js, /let missed = false;/, file);
    assert.doesNotMatch(js, /hub\.subscribe\(/, file);
  }
});

test('no module gives a time: neither page draws one', () => {
  for (const file of ['public/js/calendar.js', 'public/js/today.js', 'public/css/calendar.css', 'public/css/today.css']) {
    assert.doesNotMatch(read(file), /item\.time|__time/, file);
  }
});
