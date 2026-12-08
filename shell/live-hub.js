/**
 * One live channel for the whole page: the host's GET /api/events?all
 * (suite-core host.js `liveAll`) brings every module's notices, each as `{ module, event, data }`,
 * and the hub hands them to the modules that asked (`subscribe(mount, handlers)`), with the
 * interface of the kit's connectLive (suite-core live.js): `onChange(events)` with the changes of
 * a moment together, `onResync()`, `onAccount()` and `onState(state)`. A module mounted in the
 * shell gets it through the page registry (`live`), where its kit's connectLive delegates; on its
 * own page it keeps its own channel.
 *
 * A module put away (its window out of sight, windows.js `onPause(module, true, { hidden: true })`)
 * is held (`hold(mount, true)`): its own subscription hears no notice meanwhile, only that it
 * missed something, and once it is back (`hold(mount, false)`, after its resume()) one `onResync()`
 * for everything, whatever came. A put-away module's copy on the device is fresh.js's, whose
 * subscription says it is the background's (`{ background: true }`) and hears everything as it
 * comes: before, a hidden module read each notice twice, once for its copy and once for a screen
 * nobody saw. Its state and its account's changes it still hears.
 *
 * The shell itself hears that the person's account changed (`onAccount(fn)`: their modules
 * turned on or off, or put in another order, on this device or another), once for the moment
 * whichever module's channel said it.
 *
 * The channel opens with the first subscriber and stays while the shell lives (its live dot
 * listens too). EventSource reconnects by itself with Last-Event-ID; closed for good (a 401, a
 * restart), it is opened again after a wait that grows up to a minute, with the last id it saw as
 * `&last=`. A `hello` after a cut that says `replayed` (suite-core 0.165.0) came after what was
 * missed, so nothing more is needed; one that doesn't, or is someone else's, asks every subscriber
 * to reload what it shows, as connectLive does. That machine (the EventSource, its last id, its
 * waits and its hello) is the kit's own channel's (suite-core live.js `liveSource`), given here by
 * work.js: written twice, they drifted.
 *
 * No page here: the kit's machine, EventSource and the timers come in, so test/shell.test.js drives
 * it from node.
 */
const GROUP_MS = 300;
/** The channel's own names; anything else a module publishes reaches onChange. */
const OWN = new Set(['hello', 'resync', 'account']);

/**
 * @param {object} options
 * @param {Function} options.liveSource  the kit's channel machine (suite-core live.js)
 * @param {string} [options.url]
 * @param {Function} [options.EventSource]
 * @param {object} [options.timers]  setTimeout/clearTimeout
 */
export function createLiveHub({ liveSource, url = '/api/events?all', EventSource: Source = globalThis.EventSource, timers = globalThis } = {}) {
  /** Each subscriber: { mount, handlers, events: Set|null, background, missed, pending: [], timer } */
  const subscribers = new Set();
  /** The modules put away (hold): their own subscriptions note what they miss instead of hearing it. */
  const held = new Set();
  /** Whether a subscriber is a module's own while it is put away: it only notes that it missed something. */
  const away = (sub) => !sub.background && held.has(sub.mount);
  const watchers = new Set();
  const accountWatchers = new Set();
  let accountTimer = null;
  let state = 'closed';

  const each = (fn, mount = null) => {
    for (const sub of [...subscribers]) {
      if (mount && sub.mount !== mount) continue;
      try { fn(sub); } catch (err) { console.error(err); }
    }
  };

  function setState(next) {
    if (next === state) return;
    state = next;
    each((sub) => sub.handlers.onState?.(next));
    for (const fn of watchers) fn(next);
  }

  /** The account changed: the shell hears it once, though every module's channel says it. */
  function accountChanged() {
    if (accountTimer || !accountWatchers.size) return;
    accountTimer = timers.setTimeout(() => {
      accountTimer = null;
      for (const fn of [...accountWatchers]) {
        try { fn(); } catch (err) { console.error(err); }
      }
    }, GROUP_MS);
  }

  const flush = (sub) => {
    sub.timer = null;
    const batch = sub.pending;
    sub.pending = [];
    if (!batch.length || !subscribers.has(sub)) return;
    // Put away while they waited: what they say is read once it is back.
    if (away(sub)) sub.missed = true;
    else sub.handlers.onChange?.(batch);
  };

  /** A resync for a subscriber: at once, or once its module is back. */
  const resync = (sub) => {
    if (away(sub)) sub.missed = true;
    else sub.handlers.onResync?.();
  };

  /** A module's notice, to its subscribers: changes grouped, the channel's own words as such. */
  function deliver({ module, event, data, id }) {
    if (event === 'hello') return;
    if (event === 'resync') { each(resync, module); return; }
    if (event === 'account') { each((sub) => sub.handlers.onAccount?.(), module); accountChanged(); return; }
    each((sub) => {
      if (sub.events && event !== 'change' && !sub.events.has(event)) return;
      if (away(sub)) { sub.missed = true; return; }
      sub.pending.push({ event, id: id ?? null, data });
      if (!sub.timer) sub.timer = timers.setTimeout(() => flush(sub), GROUP_MS);
    }, module);
  }

  /** One SSE message: a module's notice (`{ module, event, data }`), or the channel's own. */
  const receive = (name, message) => {
    let body = null;
    try { body = message.data ? JSON.parse(message.data) : null; } catch { body = null; }
    if (body && typeof body === 'object' && typeof body.module === 'string') {
      deliver({ module: body.module, event: String(body.event || (name === 'message' ? 'change' : name)), data: body.data ?? null, id: body.id ?? (message.lastEventId || null) });
      return;
    }
    // The channel's own word, as an event's name or as `{ event }` in a plain message.
    const word = name === 'message' && typeof body?.event === 'string' ? body.event : name;
    if (word === 'hello') {
      // On the host's channel the hello is `{ module: null, event, data }`; on a module's, its data.
      const info = name === 'message' ? body?.data : body;
      // Back after a cut: what was missed came before this hello, unless the server couldn't say.
      if (channel.hello(info)) each(resync);
    } else if (word === 'resync') {
      each(resync);
    } else if (word === 'account') {
      each((sub) => sub.handlers.onAccount?.());
      accountChanged();
    }
  };

  const channel = liveSource({
    url, names: ['message', 'change', ...OWN], onEvent: receive, onState: setState, EventSource: Source, timers,
    ready: () => Boolean(subscribers.size || watchers.size),
  });
  const listen = (name) => channel.listen(name);
  const open = () => channel.open();

  return {
    get state() { return state; },
    /**
     * A module's subscription, with connectLive's handlers; `events`: the other names it listens
     * to (the kit's `events` option), every one when left out. → connectLive's interface.
     */
    subscribe(mount, handlers = {}, { events = handlers.events ?? null, background = false } = {}) {
      const sub = {
        mount, handlers, events: Array.isArray(events) ? new Set(events) : null, background: Boolean(background), missed: false, pending: [], timer: null,
      };
      subscribers.add(sub);
      for (const name of sub.events || []) if (!OWN.has(name)) listen(name);
      const running = channel.running;
      if (!running) open();
      // Opening told it already; otherwise it is told how things are.
      if (running || !channel.connected) handlers.onState?.(state);
      return {
        get state() { return state; },
        // Asked for (Retry, signing in again): from scratch, so everything shown is read again.
        reconnect: () => { channel.reset(); open(); },
        stop: () => {
          subscribers.delete(sub);
          if (sub.timer) timers.clearTimeout(sub.timer);
          sub.timer = null;
          sub.pending = [];
          handlers.onState?.('closed');
        },
      };
    },
    /**
     * A module put away (`on`) or back: while put away its own subscriptions note what they miss;
     * back, each that missed something hears one `onResync()`. Subscriptions with
     * `{ background: true }` (fresh.js) hear everything all along.
     */
    hold(mount, on) {
      if (on) {
        held.add(mount);
        return;
      }
      if (!held.delete(mount)) return;
      each((sub) => {
        if (sub.background || !sub.missed) return;
        sub.missed = false;
        sub.handlers.onResync?.();
      }, mount);
    },
    /** The channel's state for the shell itself (its live dot): `fn(state)` now and on each change. */
    watch(fn) {
      watchers.add(fn);
      if (!channel.running) open();
      fn(state);
      return () => watchers.delete(fn);
    },
    /** The person's account changed, here or on another device: `fn()` once a moment. → stops it. */
    onAccount(fn) {
      accountWatchers.add(fn);
      return () => accountWatchers.delete(fn);
    },
    /** Closes for good (signing out). */
    stop() {
      subscribers.clear();
      held.clear();
      watchers.clear();
      accountWatchers.clear();
      if (accountTimer) timers.clearTimeout(accountTimer);
      accountTimer = null;
      channel.close();
      state = 'closed';
    },
  };
}
