/**
 * The copies of the modules not on screen kept up to date (shell/fresh.js), driven from node: a
 * hub that hands notices as live-hub.js does, modules with or without `refreshDevice`, and timers
 * run by hand.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { keepCopiesFresh, COLD_MS, FRESH_KEY } from '../shell/fresh.js';

function fakeTimers() {
  const queue = new Map();
  let id = 0;
  return {
    setTimeout: (fn, ms) => { queue.set(++id, { fn, ms }); return id; },
    clearTimeout: (n) => queue.delete(n),
    async run() {
      for (const [n, { fn }] of [...queue]) { queue.delete(n); fn(); }
      await new Promise((resolve) => setImmediate(resolve));
    },
    waits: () => [...queue.values()].map((q) => q.ms),
  };
}

function fakeHub() {
  const subs = new Map();
  const options = new Map();
  return {
    subscribe(mount, handlers, given) {
      subs.set(mount, handlers);
      options.set(mount, given);
      return { stop: () => subs.delete(mount) };
    },
    options: (mount) => options.get(mount),
    change: (mount, events) => subs.get(mount)?.onChange(events),
    resync: (mount) => subs.get(mount)?.onResync(),
    has: (mount) => subs.has(mount),
  };
}

function fakeStorage(items = {}) {
  const map = new Map(Object.entries(items));
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), map };
}

function setUp({ shown = [], modules = ['tasks', 'notes', 'next'], online = true, storage = fakeStorage(), userId = 7 } = {}) {
  const timers = fakeTimers();
  const hub = fakeHub();
  const calls = [];
  const state = { shown: new Set(shown), modules, online, time: 100000, idles: [] };
  const refreshDevice = (mount) => async (args) => { calls.push({ mount, ...args }); };
  const code = { tasks: { refreshDevice: refreshDevice('tasks') }, notes: { refreshDevice: refreshDevice('notes') }, next: {} };
  const fresh = keepCopiesFresh({
    hub, timers, modules: () => state.modules, onScreen: (m) => state.shown.has(m), user: () => ({ id: userId }),
    load: async (m) => code[m] ?? null, online: () => state.online, now: () => state.time,
    idle: (fn) => state.idles.push(fn), storage,
  });
  fresh.follow();
  return { timers, hub, calls, state, fresh, storage };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test('after the start, every module not on screen brings its copy up to date; the one shown keeps its own', async () => {
  const { timers, calls, fresh, state, hub } = setUp({ shown: ['tasks'] });
  assert.deepEqual(hub.options('notes'), { background: true }, 'heard as the background: a module put away hears none of its own');
  let drawn;
  fresh.afterStart({ drawn: new Promise((resolve) => { drawn = resolve; }) });
  await settle();
  assert.equal(state.idles.length, 0, 'not before the windows in sight are drawn');
  assert.deepEqual(timers.waits(), [], 'no fixed timer');
  drawn();
  await settle();
  assert.equal(state.idles.length, 1, 'then once the page is idle');
  state.idles.shift()();
  await timers.run();
  await timers.run();
  assert.deepEqual(calls, [{ mount: 'notes', user: { id: 7 }, events: null }], 'Next has no refreshDevice: left as it is');
});

test('a start soon after the last one asks nothing again: when each copy was refreshed is kept on the device, per person', async () => {
  const storage = fakeStorage();
  const first = setUp({ storage });
  first.fresh.afterStart();
  await settle();
  first.state.idles.shift()();
  await first.timers.run();
  await first.timers.run();
  assert.deepEqual(first.calls.map((c) => c.mount), ['tasks', 'notes']);
  assert.deepEqual(JSON.parse(storage.getItem(FRESH_KEY)), { user: '7', at: { tasks: 100000, notes: 100000 } }, 'only those refreshed (Next has no refreshDevice)');
  first.fresh.stop();

  // The app closed and opened again a minute later: nothing is read again, only what each module
  // left waiting is sent (no notices: its refreshDevice sends its queue and stops there).
  const again = setUp({ storage });
  again.state.time = 100000 + 60000;
  again.fresh.afterStart();
  await settle();
  again.state.idles.shift()();
  await again.timers.run();
  assert.deepEqual(again.calls.map((c) => [c.mount, c.events]), [['tasks', []], ['notes', []]]);
  again.calls.length = 0;
  // Its notices still bring it up to date, and a resync everything.
  again.hub.resync('notes');
  await again.timers.run();
  assert.deepEqual(again.calls.map((c) => c.mount), ['notes']);
  again.fresh.stop();

  // Past COLD_MS: everything again, but Notes', refreshed by that resync a minute after.
  const later = setUp({ storage });
  later.state.time = 100000 + COLD_MS;
  later.fresh.afterStart();
  await settle();
  later.state.idles.shift()();
  await later.timers.run();
  await later.timers.run();
  assert.deepEqual(later.calls.map((c) => [c.mount, c.events]), [['tasks', null], ['notes', []]]);

  // Someone else on this device: their copies, whatever was kept for the one before.
  const other = setUp({ storage, userId: 8 });
  other.state.time = 100000 + COLD_MS + 1000;
  other.fresh.afterStart();
  await settle();
  other.state.idles.shift()();
  await other.timers.run();
  await other.timers.run();
  assert.deepEqual(other.calls.map((c) => c.mount), ['tasks', 'notes']);
  assert.equal(JSON.parse(storage.getItem(FRESH_KEY)).user, '8');
});

test('a refresh of everything that fails is not kept as done; a broken record is as none', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const storage = fakeStorage({ [FRESH_KEY]: '{not json' });
  const timers = fakeTimers();
  const hub = fakeHub();
  let tries = 0;
  const fresh = keepCopiesFresh({
    hub, timers, modules: () => ['notes'], onScreen: () => false, user: () => ({ id: 1 }), online: () => true, storage,
    load: async () => ({ refreshDevice: async () => { tries += 1; throw new Error('500'); } }), idle: (fn) => fn(),
  });
  fresh.follow();
  fresh.afterStart();
  await settle();
  await timers.run();
  assert.equal(tries, 1);
  assert.equal(storage.getItem(FRESH_KEY), '{not json', 'nothing kept');
});

test('a module’s notices while it is away: read together, only what they name', async () => {
  const { timers, hub, calls } = setUp({ shown: ['tasks'] });
  hub.change('notes', [{ event: 'change', id: '1', data: { note_id: 40 } }]);
  hub.change('notes', [{ event: 'change', id: '2', data: { note_id: 41 } }]);
  hub.change('tasks', [{ event: 'change', id: '3', data: {} }]);   // on screen: its own
  assert.deepEqual(timers.waits(), [2000]);
  await timers.run();
  assert.deepEqual(calls, [{
    mount: 'notes', user: { id: 7 },
    events: [{ event: 'change', id: '1', data: { note_id: 40 } }, { event: 'change', id: '2', data: { note_id: 41 } }],
  }]);
  // The channel may have missed something: everything.
  hub.resync('notes');
  await timers.run();
  assert.deepEqual(calls[1], { mount: 'notes', user: { id: 7 }, events: null });
});

test('without a signal nothing is asked; back in sight, everything at most once a minute', async () => {
  const { timers, calls, state, fresh } = setUp();
  state.online = false;
  fresh.everything({ force: true });
  await timers.run();
  assert.deepEqual(calls, []);
  state.online = true;
  fresh.everything();
  await timers.run();
  assert.deepEqual(calls.map((c) => c.mount), ['tasks', 'notes']);
  state.time = 130000;
  fresh.everything();
  await timers.run();
  assert.equal(calls.length, 2, 'half a minute later: nothing again');
  state.time = 161000;
  fresh.everything();
  await timers.run();
  assert.equal(calls.length, 4);
});

test('a module turned off is no longer heard; one shown meanwhile is left to itself', async () => {
  const { timers, hub, calls, state, fresh } = setUp();
  hub.change('notes', [{ event: 'change', id: '1', data: {} }]);
  state.shown.add('notes');
  await timers.run();
  assert.deepEqual(calls, [], 'shown before its turn: it keeps its copy itself');
  state.modules = ['tasks'];
  fresh.follow();
  assert.equal(hub.has('notes'), false);
  fresh.stop();
  assert.equal(hub.has('tasks'), false);
});

test('a refresh that fails is said in the console and the next one still goes', async (t) => {
  const timers = fakeTimers();
  const hub = fakeHub();
  let tries = 0;
  t.mock.method(console, 'warn', () => {});
  const fresh = keepCopiesFresh({
    hub, timers, modules: () => ['notes'], onScreen: () => false, user: () => ({ id: 1 }), online: () => true,
    load: async () => ({ refreshDevice: async () => { tries += 1; if (tries === 1) throw new Error('500'); } }),
  });
  fresh.follow();
  fresh.everything({ force: true });
  await timers.run();
  hub.change('notes', [{ event: 'change', id: '1', data: {} }]);
  await timers.run();
  assert.equal(tries, 2);
  assert.equal(console.warn.mock.callCount(), 1);
});

test('what came without a signal waits for it: the signal back reads it, and everything when everything was asked', async () => {
  // A start whose refresh of everything fell while the signal was gone, then notices meanwhile:
  // dropped, nothing brought the copies up to date for the rest of that session.
  const { timers, calls, fresh, state, hub } = setUp({ online: false });
  fresh.everything({ force: true });
  await timers.run();
  hub.change('notes', [{ event: 'change', id: 1 }]);
  await timers.run();
  assert.deepEqual(calls, [], 'nothing without a signal');
  fresh.signalBack();
  await timers.run();
  assert.deepEqual(calls, [], 'still none: the browser says so');
  state.online = true;
  fresh.signalBack();
  await timers.run();
  await timers.run();
  assert.deepEqual(calls.map((c) => [c.mount, c.events]), [['tasks', null], ['notes', null]], 'everything, as asked, the notice with it');
  calls.length = 0;
  fresh.signalBack();
  await timers.run();
  assert.deepEqual(calls.map((c) => [c.mount, c.events]), [['tasks', []], ['notes', []]], 'read once; then only what waits to be sent');
});

test('what a module left waiting goes on starting and with the signal back, also not on screen and inside COLD_MS', async () => {
  // A change made offline in Next, the app opened again on Tasks: before, it waited for Next to be opened.
  const storage = fakeStorage({ [FRESH_KEY]: JSON.stringify({ user: '7', at: { tasks: 100000, notes: 100000 } }) });
  const { timers, calls, fresh, state } = setUp({ shown: ['tasks'], storage, online: false });
  state.time = 100000 + 60000;
  fresh.afterStart();
  await settle();
  state.idles.shift()();
  await timers.run();
  assert.deepEqual(calls, [], 'nothing without a signal');
  state.online = true;
  fresh.signalBack();
  await timers.run();
  assert.deepEqual(calls.map((c) => [c.mount, c.events]), [['notes', []]], 'the signal back: sent, and nothing read; Tasks is on screen and sends its own');
});
