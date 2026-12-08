/**
 * How the host's own pages (the calendar, calendar.js, and the day, today.js) stay fresh: a
 * module's change, from anywhere, asks again what is in sight. In Work's window, through its
 * shell's one live channel (live-hub.js), each module the page shows; on its own page, when it is
 * back in sight. Changes close together are asked for once. Put away in Work's shell (its window
 * hidden, or inert while it closes), it asks nothing: it notes that something changed, and asks
 * once when the shell shows it again (`cw-shown`). Left open past midnight (a window of the desk
 * lives for days), the new day is asked for the next time it is in sight, whatever it missed.
 */

/**
 * @param {object}   options
 * @param {Function} options.refresh   asks again what is in sight, quietly
 * @param {Function} options.modules   () => the modules the page shows ([{ mount }])
 * @param {Function} [options.newDay]  () => whether the device's day is no longer the one drawn
 * @param {Function} [options.registry]  the kit's workRegistry (suite mount.js): the shell's page registry
 * @param {number}   [options.delay]   how long changes close together wait for each other
 * @returns {{ listen: Function, caughtUp: Function, hub: object|null }}
 *   listen(): subscribe to the modules shown not heard yet; caughtUp(): what it missed was just asked.
 */
export function stayFresh({
  refresh, modules, newDay = () => false, registry = () => null, delay = 400, win = globalThis.window, doc = globalThis.document,
}) {
  const heard = new Map();
  let soon = null;
  let missed = false;
  const away = () => {
    try { return Boolean(win.frameElement?.closest('[hidden], [inert]')); } catch { return false; }
  };
  const later = () => {
    if (away()) {
      missed = true;
      return;
    }
    clearTimeout(soon);
    soon = setTimeout(refresh, delay);
  };
  /** Back in sight: the new day if the clock went past midnight meanwhile, or what it missed. */
  const backInSight = () => {
    if (newDay()) {
      missed = false;
      clearTimeout(soon);
      refresh();
      return;
    }
    if (!missed) return;
    missed = false;
    later();
  };
  win.addEventListener('cw-shown', backInSight);

  let hub = null;
  try { hub = win.parent && win.parent !== win ? registry(win.parent.document)?.live ?? null : null; } catch { hub = null; }
  function listen() {
    if (!hub) return;
    for (const { mount } of modules() || []) {
      if (heard.has(mount)) continue;
      heard.set(mount, hub.subscribe(mount, { onChange: later, onResync: later }));
    }
  }
  // The shell lives on after this page (its window loaded again, or dropped): nothing left subscribed.
  win.addEventListener('pagehide', () => { for (const subscription of heard.values()) subscription.stop(); heard.clear(); });
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState !== 'visible') return;
    if (!hub) later();
    else backInSight();
  });

  return { listen, caughtUp: () => { missed = false; }, hub };
}
