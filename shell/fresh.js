/**
 * Every module's copy on this device kept up to date while Cronum Work is open, also those not on
 * screen. A module draws itself offline from a copy it keeps (IndexedDB); one that isn't mounted,
 * or whose window is put away, doesn't hear its notices, so its copy stays as it was the last time
 * it was shown. Opened later without a signal it showed old things, and a note edited from an old
 * version became a conflict copy once the signal was back.
 *
 * So the shell asks each module not on screen to bring its copy up to date, through
 * `refreshDevice({ user, events })` from its main.js (the module instance `mount` uses; a module
 * without it is left as it is): with the notices that came for it (`events`), or everything its copy
 * keeps (`events: null`) once the page has settled after the start and when the live channel may
 * have missed something (`onResync`). What came while there was no signal waits for it
 * (`signalBack()`, the browser's `online` and the channel opening again): it was dropped, and
 * after a start without one nothing brought the copies up to date. Nothing is
 * drawn: the module that is on screen keeps its copy itself, and one put away reloads on resume.
 *
 * What a module left waiting to be sent (changes made without a signal) goes on starting, whatever
 * `COLD_MS` says, and each time the signal is back: `refreshDevice({ user, events: [] })`, which
 * sends the module's queue first and, with no notices, reads nothing more. Before, a change made
 * offline in one module waited until that module was opened again.
 *
 * The notices come from the shell's one live channel (live-hub.js), heard as the background's
 * (`{ background: true }`: a module put away hears none of its own, only one resync once it is
 * back); a module's requests are its own, a few small ones, and at most one refresh of everything
 * a minute per module.
 *
 * The refresh of everything after the start waits for the windows in sight to be drawn and for a
 * moment the page is idle (requestIdleCallback), and is not repeated for a module whose copy was
 * brought up to date on this device, for the same person, less than `COLD_MS` ago: when that was
 * is kept in localStorage (`work.fresh`), so a start a minute after the last one (iOS closes an
 * installed app often) asks nothing again.
 *
 * No page here: the hub, the module loader and the timers come in, so test/fresh.test.js drives it
 * from node.
 */
/** The notices of a moment, together. */
const GROUP_MS = 2000;
/** After the start, once the windows in sight are drawn: at most this long waiting for the page to be idle. */
const IDLE_MS = 4000;
/** Without requestIdleCallback (Safari), this long after they are drawn. */
const NO_IDLE_MS = 1500;
/** A refresh of everything on starting, not again for a module refreshed this recently on this device. */
export const COLD_MS = 15 * 60000;
/** When each module's copy was last brought up to date entirely, on this device: { user, at: { mount: ms } }. */
export const FRESH_KEY = 'work.fresh';
/** A refresh of everything asked without a gap of its own (`everything()`): at most once in this long per module. */
const AGAIN_MS = 60000;

/**
 * @param {object} options
 * @param {object} options.hub               live-hub.js: `subscribe(mount, handlers)`
 * @param {Function} options.modules         () → the mounts of this person's modules
 * @param {Function} options.onScreen        (mount) → whether its window is mounted and in view
 * @param {Function} options.load            (mount) → its main.js's exports, or null
 * @param {Function} options.user            () → who is signed in
 * @param {Function} [options.online]        () → whether there is a signal
 * @param {Function} [options.now]
 * @param {object}   [options.timers]        setTimeout/clearTimeout
 * @param {Function} [options.idle]          (fn) → runs fn once the page is idle
 * @param {object}   [options.storage]       localStorage
 */
export function keepCopiesFresh({
  hub, modules, onScreen, load, user, online = () => globalThis.navigator?.onLine !== false,
  now = Date.now, timers = globalThis, idle = whenIdle(timers), storage = globalThis.localStorage,
}) {
  /** Each module heard: { subscription, events: [], all: false, timer, running, again, lastAll } */
  const heard = new Map();
  let stopped = false;

  const waiting = (mount) => {
    let it = heard.get(mount);
    if (!it) {
      it = { subscription: null, events: [], all: false, send: false, timer: null, running: false, again: false, lastAll: 0, offline: false };
      heard.set(mount, it);
    }
    return it;
  };

  /** This device's record of the last refreshes of everything, the signed-in person's only. */
  const whose = () => (user()?.id == null ? null : String(user().id));
  function kept() {
    try {
      const record = JSON.parse(storage?.getItem(FRESH_KEY) || 'null');
      return record && record.user === whose() && record.at && typeof record.at === 'object' ? record.at : {};
    } catch { return {}; }
  }
  function keep(mount, at) {
    if (whose() == null) return;
    try { storage?.setItem(FRESH_KEY, JSON.stringify({ user: whose(), at: { ...kept(), [mount]: at } })); } catch { /* private mode, or full */ }
  }

  /** What came for a module not on screen: read soon, with whatever else comes meanwhile. */
  function queue(mount, events) {
    if (stopped || onScreen(mount)) return;
    const it = waiting(mount);
    if (events) it.events.push(...events);
    else it.all = true;
    if (!it.timer) it.timer = timers.setTimeout(() => run(mount), GROUP_MS);
  }

  /** Only what each module not on screen left waiting to be sent, soon (sendWaiting). */
  function sendWaiting() {
    if (stopped) return;
    for (const mount of modules()) {
      if (onScreen(mount)) continue;
      const it = waiting(mount);
      it.send = true;
      if (!it.timer) it.timer = timers.setTimeout(() => run(mount), GROUP_MS);
    }
  }

  async function run(mount) {
    const it = waiting(mount);
    it.timer = null;
    if (it.running) {
      it.again = true;
      return;
    }
    const all = it.all;
    const events = it.events;
    const send = it.send;
    it.all = false;
    it.events = [];
    it.send = false;
    // Shown meanwhile, it keeps its copy itself.
    if (stopped || onScreen(mount) || (!all && !events.length && !send)) return;
    // Without a signal it waits for it, with whatever else comes meanwhile (signalBack).
    if (!online()) {
      it.all = it.all || all;
      it.send = it.send || send;
      it.events.unshift(...events);
      it.offline = true;
      return;
    }
    it.running = true;
    try {
      const refresh = (await load(mount))?.refreshDevice;
      if (typeof refresh === 'function') {
        const at = now();
        if (all) it.lastAll = at;
        await refresh({ user: user(), events: all ? null : events });
        if (all) keep(mount, at);
      }
    } catch (err) {
      console.warn(`${mount}: its copy could not be brought up to date`, err);
    } finally {
      it.running = false;
      if (it.again) {
        it.again = false;
        run(mount);
      }
    }
  }

  /**
   * Everything of every module not on screen; without `force`, not one read less than `gap` ago
   * (a minute; on starting, `COLD_MS`, by what this device kept).
   */
  function everything({ force = false, gap = AGAIN_MS, stored = false } = {}) {
    const last = stored ? kept() : {};
    for (const mount of modules()) {
      const at = Math.max(waiting(mount).lastAll, Number(last[mount]) || 0);
      if (force || !at || now() - at >= gap) queue(mount, null);
    }
  }

  return {
    everything,
    /** The signal is back: what waited for it is read now, and what each module left waiting is sent. */
    signalBack() {
      for (const [mount, it] of heard) {
        if (!it.offline) continue;
        it.offline = false;
        if (!it.timer) it.timer = timers.setTimeout(() => run(mount), GROUP_MS);
      }
      sendWaiting();
    },
    /** Listens for this person's modules: those turned on are heard, those turned off no longer. */
    follow() {
      const using = new Set(modules());
      for (const [mount, it] of heard) {
        if (using.has(mount)) continue;
        it.subscription?.stop();
        if (it.timer) timers.clearTimeout(it.timer);
        heard.delete(mount);
      }
      for (const mount of using) {
        const it = waiting(mount);
        it.subscription ??= hub.subscribe(mount, {
          onChange: (events) => queue(mount, events),
          onResync: () => queue(mount, null),
        }, { background: true });
      }
    },
    /**
     * Everything of every module not on screen, once the start has settled: the windows in sight
     * drawn (`drawn`), then a moment the page is idle; not for a module refreshed less than
     * `COLD_MS` ago on this device. What each one left waiting to be sent goes then in any case.
     */
    afterStart({ drawn = null } = {}) {
      Promise.resolve(drawn).catch(() => {}).then(() => {
        if (!stopped) idle(() => {
          everything({ gap: COLD_MS, stored: true });
          sendWaiting();
        });
      });
    },
    stop() {
      stopped = true;
      for (const it of heard.values()) {
        it.subscription?.stop();
        if (it.timer) timers.clearTimeout(it.timer);
      }
      heard.clear();
    },
  };
}

/** Once the page is idle (requestIdleCallback, waiting `IDLE_MS` at most); without it, a moment later. */
export function whenIdle(timers = globalThis) {
  return (fn) => {
    if (typeof globalThis.requestIdleCallback === 'function') globalThis.requestIdleCallback(() => fn(), { timeout: IDLE_MS });
    else timers.setTimeout(fn, NO_IDLE_MS);
  };
}
