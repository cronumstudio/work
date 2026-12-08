/**
 * Cronum Work's one-document shell (CLAUDE.md "One-document shell"), the app's
 * start at / and at /w/: one page, one rail, and each module in a window of it, mounted with its own
 * code (`mount(root, ctx)` from the module's main.js, so each keeps its kit, its catalog and its
 * API by its own address). A module whose main.js has no `mount` yet opens in a frame inside the
 * same window.
 *
 * - The rail is Work's, once for every window: the brand and the live dot, the modules, the
 *   layouts (one to four columns, or 2×2), Settings and the notice of a new version. The
 *   account is all in Settings, signing out too: the rail has no button of its own for it.
 * - The windows are suite-core windows.js's: reordered by their heads, resized by the bars between
 *   them, one at a time with tabs on a phone; at most four mounted, the least recently used one
 *   unmounted beyond.
 * - Each window's module gets its ctx (suite-core mount.js): its route, its own history, whether
 *   it has the keyboard, `open()` for anything elsewhere, and the page's theme and language. The
 *   kit reaches the same services without a ctx through the page registry
 *   (`document[Symbol.for('cronum.work')]`), which this page alone sets: one live channel for all
 *   (live-hub.js), one theme (`suite.theme`), one language, one version (`updates`).
 * - Opening something (a link chip, `ctx.open`) goes to the window that shows its module; with
 *   none, to the window used least recently, or, with one window, in its place, and Back returns
 *   (places.js decideOpen). The address mirrors the windows: `/w/?w=tasks:list/12|notes:%23/n/55`,
 *   which reloaded or shared opens the same.
 */
import { el, svg as svgNode, clear } from '../suite/dom.js';
import { t, loadLanguage, savedLanguage, currentLanguage } from '../suite/i18n.js';
import { api, SessionExpired, Offline } from '../suite/api.js';
import { signIn, signOutHere } from '../suite/signin.js';
import { icon } from '../suite/icons.js';
import { banner, menu, closeMenu, backLayer, afterBackLayers } from '../suite/ui.js';
import { applyUpdate, watchNewCode } from '../suite/update.js';
import { THEMES, PAINT_ATTRIBUTES, rgbOf, watchAppVersion } from '../suite/app-start.js';
import { registerWorker } from '../suite/worker.js';
import { SETTINGS_EVENT, SETTINGS_GOTO_EVENT, OPEN_EVENT, DRAWER_EVENT, applyLook, hostModules } from '../suite/base.js';
import { createWindows, readLayout, fitColumns } from '../suite/windows.js';
import { fitToKeyboard } from '../suite/keyboard.js';
import { prepareUpload } from '../suite/images.js';
import { nativeReady, postNative, onNative, markShellWindow, aloneAddress } from '../suite/native.js';
import { liveSource, paintLive } from '../suite/live.js';
import { startUsageBeat } from '../suite/metrics-beat.js';
import {
  placeOf, hostPageOf, openedBy, DAY_PAGE, parseRef, linkRoute, encodeWindows, decodeWindows, visibleOf, viewOf, viewsFor,
  keepAvailable, layoutWith, replaceIn, showInstead, pickerOptions, decideOpen, moduleOfFrom, startRecord,
  readStartRecord, firstRun, startLayout, afterFailure, SHEETS, CROC, KEYS_EVERY_MS, askKeys,
} from './places.js';
import { createLiveHub } from './live-hub.js';
import { keepCopiesFresh, whenIdle, FRESH_KEY } from './fresh.js';
import { startWith, checkLater, followAccount, holdUntilReady, whenCalm, CHECK_PATIENCE_MS } from './starting.js';
import { startLinkAgent } from './links-agent.js';
import { copyTo, watchOwners } from './owner.js';
import { perf, shown as perfShown } from './perf.js';

const APP = { id: 'work', name: 'Cronum Work', icon: '/icons/favicon.svg?v=2' };
/** Where the shell was opened, and keeps its address: the app's start (`/`), or `/w/` (server/shell.js). */
const HOME = window.location.pathname === '/' ? '/' : '/w/';
/**
 * What a notice tapped with Work closed opens (suite-core sw-core.js `holds`), and a module's page
 * loaded on its own in the app (suite-core native.js `hostShellAddress`): `/?open=<the module's
 * address>`. Read now: the first mirror() writes the windows' address over it.
 */
const OPENING = new URLSearchParams(window.location.search).get('open');
/** The address the page was opened at: a launch that brings this window to the front with it again (launchQueue) opens nothing more. */
const OPENED_AT = window.location.href;
/**
 * Back from the provider's checkout: `/?billing=done` or `=canceled` (suite-core billing.js), or with the
 * module it was bought from, `/?open=/<module>/&billing=done`. Read now, as OPENING is.
 */
const BILLING_BACK = ['done', 'canceled'].includes(new URLSearchParams(window.location.search).get('billing'));
/**
 * A link from outside to a section of the account's Settings (`/?settings=plan`, the web's "Buy"
 * on its Pro plan): opened once the windows are drawn. Read now, as OPENING is.
 */
const SETTINGS_ASKED = new URLSearchParams(window.location.search).get('settings') || null;
/** Each module's route of last time, on this device, for a window opened with none. */
const ROUTES_KEY = 'work.routes';
/** The theme, one for the whole page (theme.js paints it before anything shows). */
const THEME_KEY = 'suite.theme';
/** The scoped sheets need `@scope`; without it a module opens in a frame of its page. */
const SCOPED = typeof CSSScopeRule !== 'undefined';

const desk = document.querySelector('.cw-desk');
const railNode = document.querySelector('.cw-rail');
const banners = document.querySelector('.cw-banners');
const phone = window.matchMedia('(max-width: 767.98px)');
const darkScreen = window.matchMedia('(prefers-color-scheme: dark)');

/** The modules this person uses, as the host lists them (GET /api/modules): mount → entry. */
const byMount = new Map();
/** Each module's window once made: { module, node, head, body, handle, mounting, abort, route, routeFns, frame }. */
const wins = new Map();
/** The route a window opens on, when it is made: from the address, ctx.open, or last time. */
const startRoutes = new Map();
/** When each window was last used (higher: later), for where something opened goes. */
const used = new Map();
let usedTick = 0;
let windows = null;
let agent = null;
let user = null;
let updates = null;
/** The copies of the modules not on screen kept up to date (fresh.js), once the server has said who is signed in. */
let fresh = null;
/** After a start from what was kept (starting.js checkLater): who is signed in, asked until the server says. */
let checking = null;
/** Once the windows in sight on starting are drawn (or `DRAWN_PATIENCE_MS` passed): what waits for the first draw. */
let drawnAtStart = null;
const DRAWN_PATIENCE_MS = 20000;
/** A moment the page is idle (requestIdleCallback, or a little later where there is none). */
const idle = whenIdle(globalThis);

/* ----------------------------- the page's services ---------------------------- */

const hub = createLiveHub({ liveSource });

/**
 * A newer worker took this page over (another window reloaded, a notice came): what it loads from
 * now on is the new copy, which the code it runs may not load with (suite-core update.js
 * watchNewCode). It is brought in the next time Work is out of sight with nothing unsaved, as any
 * new version (watchAppVersion `quietly`); meanwhile code loaded late brings it at once (laterCode).
 */
const newCode = watchNewCode({ onNew: () => updates?.check() });
/** Before loading code late: with a newer copy in charge, the new version instead (the windows stay in the address). */
function laterCode() {
  if (!newCode.stale()) return false;
  applyUpdate();
  return true;
}

/**
 * A module's own question before it loads code late (its Settings, Notes' editor): with a newer copy
 * in charge, what it would load is the new copy's, which the code it runs may not load with. Then it loads nothing, and the notice of a new version shows. → whether so.
 */
function lateCode() {
  if (!newCode.stale()) return false;
  updates?.check({ announce: true });
  return true;
}

const storedTheme = () => {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
};
let themeChoice = THEMES.includes(storedTheme()) ? storedTheme() : 'system';

function paintTheme() {
  const dark = themeChoice === 'dark' || (themeChoice === 'system' && darkScreen.matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}

/**
 * The status bar (opaque in Work installed on an iPhone, index.html) in the ground of Work's bar
 * under it, whenever the theme or the look changes it, here or in Settings.
 */
function paintStatusBar() {
  // As `rgb()`, which a theme-color takes; a ground with nothing showing paints black, as it always did here.
  const ground = rgbOf(getComputedStyle(railNode || document.body).backgroundColor, { transparent: 'rgb(0, 0, 0)' });
  if (!ground) return;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute('content', ground);
}
new MutationObserver(paintStatusBar).observe(document.documentElement, { attributes: true, attributeFilter: PAINT_ATTRIBUTES });

/** One theme for every window: the shell owns `<html data-theme>`, the modules ask it. */
const theme = {
  current: () => themeChoice,
  set(next) {
    if (!THEMES.includes(next)) return;
    themeChoice = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode: this page only */ }
    paintTheme();
  },
};
darkScreen.addEventListener('change', () => { if (themeChoice === 'system') paintTheme(); });

const languageWatchers = new Set();
/** One language for every window: chosen in any module's Settings, every module draws itself again. */
const language = {
  current: () => currentLanguage(),
  async set(lang) {
    const now = await loadLanguage(lang);
    paintRail();
    windows?.relabel?.();
    // The host's pages read the language as they load, and stay: those on the desk and those over it.
    const frames = [...[...placed].map((name) => wins.get(name)?.frame), ...pageWindows.map((page) => page.frame)];
    for (const frame of frames) {
      try { frame?.contentWindow.location.reload(); } catch { /* still loading: it reads the new one */ }
    }
    for (const fn of [...languageWatchers]) {
      try { await fn(now); } catch (err) { console.error(err); }
    }
    return now;
  },
  onChange(fn, { signal } = {}) {
    languageWatchers.add(fn);
    signal?.addEventListener('abort', () => languageWatchers.delete(fn), { once: true });
  },
};

// The registry, before any module's code is imported: their kit looks for it as it starts.
document[Symbol.for('cronum.work')] = Object.freeze({
  open: (target, options) => open(target, options),
  live: { subscribe: (mount, handlers, options) => hub.subscribe(mount, handlers, options) },
  theme,
  language,
  // The one way out, for a module's Settings: its kit's signOut comes here (`leave`, below).
  signOut: (options) => leave(options),
  // The whole app's version, for a module's Settings › About: the modules here watch none of their own.
  get updates() { return updates; },
  applyUpdate,
});

/**
 * A notice tapped while Work is open (suite-core sw-core.js `holds`): its window here, the others
 * staying. Heard from the page's first moment, not once the windows are there: the worker's word
 * reaches only the listeners there are when it comes, and the start may wait seconds for the
 * server. One tapped meanwhile opens once the windows are drawn.
 */
const notices = holdUntilReady();
navigator.serviceWorker?.addEventListener('message', (ev) => {
  if (ev.data?.type === 'notification-open' && typeof ev.data.url === 'string') notices.take(ev.data.url);
});

/* --------------------------------- the windows -------------------------------- */

const mounts = () => [...byMount.keys()];
/**
 * The host's pages (pageWindow, below) with a place on the desk, chosen with the arrow on a
 * window's head: a layout names them as it names modules, and windows.js may show them besides
 * the modules only while they are here (a phone's tabs list what it may show).
 */
const placed = new Set();
const onDesk = () => [...mounts(), ...placed];
/** The modules whose window is out of view (windows.js `{ hidden }`): mounted, but put away. */
const hidden = new Set();
/** Whether a module draws itself now: its window mounted and in view. */
const onScreen = (module) => Boolean(wins.get(module)?.handle) && !hidden.has(module);
const nameOf = (module) => pageNamed(module)?.title() || byMount.get(module)?.name || module;

/** A window, made (and its module mounted, or its page loaded) the first time windows.js asks for it. */
function windowOf(module) {
  if (wins.has(module)) return wins.get(module).node;
  const entry = byMount.get(module) || {};
  const page = pageNamed(module);
  const body = copyTo(el('div', { class: 'cw-win__body', 'data-module': module }));
  const name = el('span', { class: 'cw-win__name', text: nameOf(module) });
  // Only the arrow opens the menu: the name still carries the window, and maximizes it twice pressed.
  const pick = el('button', {
    type: 'button', class: 'cw-win__pick', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onClick: () => pickFor(module, pick),
  }, icon('chevron-down'));
  const head = el('header', { class: 'cw-win__head' },
    page ? el('span', { class: 'cw-win__icon', 'aria-hidden': 'true' }, icon(page.iconName))
      : el('img', { class: 'cw-win__icon', src: entry.icon || `/${module}/icons/favicon.svg`, alt: '', width: 16, height: 16 }),
    name, pick);
  const node = el('section', {
    class: 'cw-win', 'data-win': module, 'data-page': page ? module : null, 'aria-label': nameOf(module),
    style: entry.color ? `--module: ${entry.color}` : null,
  }, head, body);
  const win = {
    module, node, head, body, name, pick, handle: null, mounting: null, abort: null, frame: null, evicted: false,
    route: startRoutes.get(module) ?? keptRoutes()[module] ?? '', routeFns: new Set(),
  };
  wins.set(module, win);
  paintPick(win);
  head.addEventListener('pointerdown', (ev) => windows.grab(ev, node));
  // Whatever is pressed in a window gives it the focus: its keyboard shortcuts, its Settings.
  node.addEventListener('pointerdown', () => focusOn(module), true);
  node.addEventListener('focusin', () => focusOn(module));
  body.addEventListener('click', (ev) => followLink(win, ev));
  desk.append(node);
  mountWindow(win);
  return node;
}

const sheets = new Map();
/**
 * The module's sheets in the page, scoped to its windows by the host: once each, waited for. One
 * that doesn't come (a 429 or a 5xx on a new device, before the worker's copy) is forgotten and its
 * link taken out, and the mount fails, so the window tries again as it does when its code didn't
 * come: kept, the module stayed without its styles all the session.
 */
function loadSheets(module, tries = 0) {
  return Promise.all((SHEETS[module] || ['css/styles.css']).map((sheet) => {
    const href = `/${module}/${sheet}?scope=work`;
    if (!sheets.has(href)) {
      sheets.set(href, new Promise((resolve, reject) => {
        const link = el('link', { rel: 'stylesheet', href: tries ? `${href}&try=${tries}` : href, 'data-scoped': module });
        link.addEventListener('load', resolve, { once: true });
        link.addEventListener('error', () => {
          sheets.delete(href);
          link.remove();
          reject(new Error(`${href}: not loaded`));
        }, { once: true });
        document.head.append(link);
      }));
    }
    return sheets.get(href);
  }));
}

/** The module's own code in its window, or its page in a frame; once, until it is unmounted. */
function mountWindow(win) {
  // Shown again while it was still mounting: it stays, though it was evicted meanwhile.
  win.evicted = false;
  if (win.handle || win.mounting) return win.mounting;
  const { module } = win;
  const page = pageNamed(module);
  if (page) {
    pageInPlace(win, page);
    return null;
  }
  perf.mark(`cw:mount:${module}`);
  win.mounting = (async () => {
    if (laterCode()) return;
    // Without `@scope` its sheets would reach the whole page: its page in a frame instead. Every
    // module exports `mount` now; its main.js isn't read first to see so.
    if (!SCOPED) {
      frameWindow(win);
      return;
    }
    // Tried again, its code is asked for anew: a failed import stays failed under its address. Only
    // then: code that came and was run isn't run a second time for a sheet that didn't come.
    const [code] = await Promise.all([
      import(`/${module}/js/main.js${win.codeTries ? `?try=${win.codeTries}` : ''}`).catch((err) => {
        win.codeTries = (win.codeTries || 0) + 1;
        throw err;
      }),
      loadSheets(module, win.tries || 0),
    ]);
    if (typeof code.mount !== 'function') {
      frameWindow(win);
      return;
    }
    win.abort = new AbortController();
    win.handle = await code.mount(win.body, contextOf(win, win.abort.signal));
    perf.measure(`cw:mount:${module}`, { module });
    agent?.adopt(win.body);
    if (windows.layout.focus === module) paintTitle();
  })().catch((err) => {
    console.error(err);
    win.abort?.abort();
    win.abort = null;
    win.handle = null;
    win.failure = err;
  }).finally(() => {
    win.mounting = null;
    // Evicted before its module had finished mounting: it goes now, or a fifth would stay mounted;
    // by its window, which a module turned off meanwhile no longer has under its name.
    if (win.evicted) unmountWindow(win);
    else if (win.failure) failed(win);
  });
  return win.mounting;
}

/** How long a module that couldn't open waits before it tries once more on its own. */
const RETRY_MS = 1500;
/** When this tab last reloaded for a module that couldn't open (places.js afterFailure). */
const RELOADED_KEY = 'work.reloadedFor';
/** The page is reloading for one: another window that couldn't open waits for the same reload. */
let reloading = false;

/**
 * A module that couldn't open in its window: it tries once more on its own (a deploy under way, a
 * moment without network, or a new device's first copy coming in was enough), by reloading the
 * page when that interrupts nobody (places.js afterFailure). Then it says so, with why in small
 * print (what to send if it keeps happening), a button to try again and its page on its own.
 */
function failed(win) {
  const { module } = win;
  const err = win.failure;
  win.failure = null;
  win.tries = (win.tries || 0) + 1;
  clear(win.body);
  if (win.tries === 1) {
    setTimeout(() => {
      if (wins.get(module) !== win || win.handle) return;
      const next = reloading ? 'reload' : afterFailure({
        tries: win.tries,
        othersOpen: [...wins.values()].some((other) => other !== win && (other.handle || other.frame)),
        online: navigator.onLine !== false,
        reloadedAt: lastReload(),
      });
      if (next === 'reload') reloadFor(win);
      else mountWindow(win);
    }, RETRY_MS);
    return;
  }
  win.body.append(el('div', { class: 'cw-win__failed' },
    el('p', { class: 'kit-error', text: t('shell.mountFailed', { app: nameOf(module) }) }),
    el('p', { class: 'cw-win__why', text: String(err?.message || err || '').slice(0, 200) }),
    // The page anew, since the file that failed stays failed in this one; without a signal, in the page.
    el('button', {
      type: 'button', class: 'kit-btn kit-btn--primary', text: t('kit.shared.retry'),
      onClick: () => {
        if (navigator.onLine !== false) reloadFor(win);
        else {
          clear(win.body);
          mountWindow(win);
        }
      },
    }),
    // Alone (`?alone`): else its page goes back to the shell (suite-core native.js hostShellAddress).
    el('a', { class: 'kit-btn', href: aloneAddress(`/${module}/${win.route}`), target: '_top', text: t('shell.openAlone', { app: nameOf(module) }) })));
}

/**
 * The page loaded anew for a module that couldn't open, with the windows in its address: every file
 * of its code asked for again, from a worker's copy if one is coming in (suite-core update.js
 * applyUpdate waits for it).
 */
function reloadFor(win) {
  if (!reloading) {
    reloading = true;
    try { sessionStorage.setItem(RELOADED_KEY, String(Date.now())); } catch { /* private mode */ }
  }
  clear(win.body).append(el('div', { class: 'cw-win__failed', role: 'status' },
    el('span', { class: 'kit-spinner', 'aria-hidden': 'true' }),
    el('p', { class: 'cw-win__why', text: t('shell.reopening', { app: nameOf(win.module) }) })));
  applyUpdate();
}

function lastReload() {
  try { return Number(sessionStorage.getItem(RELOADED_KEY)) || null; } catch { return null; }
}

/** The module's whole page in a frame, in its window: a module without `mount`, or a browser without `@scope`. */
function frameWindow(win) {
  const { module } = win;
  const base = `/${module}/`;
  const frame = el('iframe', { class: 'cw-win__frame', src: base + win.route, title: nameOf(module) });
  const follow = () => {
    let where = null;
    try { where = frame.contentWindow.location; } catch { return; }
    if (!where || where.href === 'about:blank') return;
    const place = placeOf(where.href, mounts(), window.location.origin);
    if (place?.module === module) {
      if (place.route !== win.route) {
        win.route = place.route;
        mirror();
      }
    } else if (place || hostPage(where.href)) {
      // Another module's page (a link of its own), or one of the host's (the day's): its window
      // shows it, this one goes back.
      open(where.href, { from: module });
      try { frame.contentWindow.history.back(); } catch { /* gone meanwhile */ }
    } else {
      // Anything else of the site (the home, a sign-in) takes the whole page.
      window.location.assign(where.href);
    }
  };
  frame.addEventListener('load', () => {
    follow();
    try {
      frame.contentWindow.addEventListener('hashchange', follow);
      // A press in it makes its window the one in use, though the frame takes the focus away.
      frame.contentDocument.addEventListener('pointerdown', () => focusOn(module), true);
    } catch { /* not the site's any more */ }
  });
  win.frame = frame;
  win.body.append(frame);
  win.handle = {
    open: (route) => { frame.src = base + route; },
    unmount: () => frame.remove(),
    pause() {},
    resume() {},
    title: () => nameOf(module),
  };
  perf.measure(`cw:mount:${module}`, { module, framed: true });
}

/** One of the host's pages in a place on the desk: its frame, in its window, as a module's would be. */
function pageInPlace(win, page) {
  const frame = el('iframe', { class: 'cw-win__frame', src: page.src() + win.route, title: page.title() });
  frame.addEventListener('load', () => watchPage(page, frame, { inPlace: true }));
  win.frame = frame;
  win.body.append(frame);
  win.handle = {
    open: (route) => { frame.src = page.src() + route; },
    unmount: () => frame.remove(),
    pause() {},
    resume() { tellShown(frame); },
    title: page.title,
  };
}

/** A window beyond the four mounted (windows.js onEvict): its module goes, the window stays empty. */
function unmountWindow(win) {
  if (!win) return;
  win.evicted = false;
  if (!win.handle) {
    // Still mounting: unmounted as soon as it is (mountWindow), unless it is shown again first.
    if (win.mounting) win.evicted = true;
    return;
  }
  try { win.handle.unmount?.(); } catch (err) { console.error(err); }
  win.abort?.abort();
  win.abort = null;
  win.handle = null;
  win.frame = null;
  win.routeFns.clear();
  clear(win.body);
}

/** What a module gets in its window (suite-core mount.js, the contract's ctx). */
function contextOf(win, signal) {
  const { module } = win;
  return {
    embedded: true,
    module,
    base: `/${module}/`,
    root: win.body,
    signal,
    route: () => win.route,
    /** The module went somewhere of its own: the address follows, and Back returns. */
    navigate(route, { replace = false } = {}) {
      const next = String(route ?? '');
      if (next === win.route) return;
      win.route = next;
      mirror({ push: !replace });
      if (windows.layout.focus === module) paintTitle();
    },
    /** Its name changed where it is (its texts came, what it shows loaded): the tab asks title() again. */
    retitle() {
      if (windows.layout.focus === module && !signal.aborted) paintTitle();
    },
    /** The shell moves it (Back, a link): `fn(route)`. */
    onRoute(fn, { signal: until } = {}) {
      win.routeFns.add(fn);
      until?.addEventListener('abort', () => win.routeFns.delete(fn), { once: true });
    },
    active: () => windows.layout.focus === module && !win.node.hidden,
    open: (target, { from = module } = {}) => open(target, { from }),
    /** Before a late `import()` (its Settings, an editor): true when newer code has the page, and nothing should load. */
    lateCode,
    services: {
      theme,
      // Who is signed in, as the shell knows it: a module doesn't draw its copy for someone else.
      user: () => user,
      // What it subscribes goes with its window, given a signal of its own or not.
      language: { current: language.current, onChange: (fn, { signal: until = signal } = {}) => language.onChange(fn, { signal: until }) },
    },
  };
}

/** The shell takes a window's module to `route`: Back, or a link in it to itself. */
function go(win, route) {
  win.route = route;
  if (win.frame) {
    win.handle.open(route);
    return;
  }
  for (const fn of [...win.routeFns]) {
    try { fn(route); } catch (err) { console.error(err); }
  }
}

/**
 * A link pressed in a window: one to its own module (`#/p/12`, `/tasks/list/3`) moves it, one to
 * another module opens there (open), anything else is a link as any.
 */
function followLink(win, ev) {
  if (ev.defaultPrevented || ev.button > 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = ev.target.closest?.('a[href]');
  if (!a || !win.body.contains(a) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const href = a.getAttribute('href');
  if (href.startsWith('#')) {
    ev.preventDefault();
    const route = linkRoute(href, win.route);
    if (route === win.route) return;
    go(win, route);
    mirror({ push: true });
    return;
  }
  const place = placeOf(a.href, mounts(), window.location.origin);
  if (!place) return;
  ev.preventDefault();
  if (place.module !== win.module) {
    open(a.href, { from: win.module });
    return;
  }
  if (place.route === win.route) return;
  go(win, place.route);
  mirror({ push: true });
}

/* ------------------------------ focus and opening ----------------------------- */

/** The window in use: its keyboard, its Settings, the address and the tab's title. */
function focusOn(module) {
  if (!wins.has(module)) return;
  used.set(module, ++usedTick);
  if (windows.layout.focus !== module) {
    windows.focus(module);
    mirror();
  }
  paintRail();
  paintTitle();
  noteUse();
}

/**
 * The windows changed by the shell itself (something opened, a module or a layout chosen on the
 * rail), which then writes the address once, as a step Back undoes: the focus windows.js moves
 * meanwhile doesn't write it first, or that step would already be the address and none be kept.
 */
let steering = 0;
function steer(change) {
  steering += 1;
  try { return change(); } finally {
    steering -= 1;
    if (!steering) settlePages();
  }
}

/**
 * A page that no longer has a place on the desk goes, frame and all: it opens over the desk again.
 * Not at a phone's width, where the layout in sight is a single window of the one kept.
 */
function settlePages() {
  if (windows.screen === 'narrow') return;
  const shown = visibleOf(windows.layout);
  for (const name of [...placed]) {
    if (shown.includes(name)) continue;
    placed.delete(name);
    windows.drop(name);
  }
}

/** windows.js moved the focus itself (a tab on a phone, a window brought in). */
function focused(module) {
  used.set(module, ++usedTick);
  paintRail();
  paintTitle();
  noteUse();
  if (!steering) mirror();
}

/** Something to open, as a module and its route there (null route: where it is). */
function resolve(target) {
  if (target && typeof target === 'object' && typeof target.module === 'string') return target;
  const text = String(target ?? '');
  const ref = parseRef(text);
  if (ref) {
    const url = agent?.cards.get(text)?.url;
    const at = url ? (url.startsWith('/') ? placeOf(url, mounts(), window.location.origin) : { module: ref.module, route: url }) : null;
    return { module: ref.module, route: at?.module === ref.module ? at.route : null };
  }
  return placeOf(text, mounts(), window.location.origin);
}

/**
 * Opens a ref (`tasks:task:389`) or an address of a module (`/tasks/list/12`) in Work: in the
 * window that shows that module; else in the one used least recently (not the one it came from);
 * with one window, in its place, Back returning. → whether it was a module's to open.
 */
async function open(target, { from = null } = {}) {
  // The shell's own address naming what to open (`/?open=/today/`, the kit's link in Settings): that.
  if (typeof target === 'string') target = openedBy(target, window.location.origin);
  // The host's own pages (the day's, the calendar's): their place on the desk, or a window over it.
  const page = hostPage(target);
  if (page) {
    showPage(page.page, page.src);
    return true;
  }
  const place = resolve(target);
  if (!place || !byMount.has(place.module)) return false;
  closePages();
  const { module, route } = place;
  const existing = wins.get(module);
  if (!existing && route != null) startRoutes.set(module, route);
  perf.mark('cw:switch');
  const decision = decideOpen({ module, layout: windows.layout, from: moduleOfFrom(from, mounts()), used, single: phone.matches });
  steer(() => {
    if (decision.how === 'here') windows.focus(module);
    else if (decision.how === 'replace') windows.set(replaceIn(windows.layout, decision.target, module));
    else windows.show(module);
    windowOf(module);
  });
  used.set(module, ++usedTick);
  perf.switched(module);
  const win = wins.get(module);
  if (existing && route != null && route !== win.route) {
    await win.mounting;
    win.route = route;
    if (win.handle?.open) await win.handle.open(route);
    else go(win, route);
  }
  paintRail();
  paintTitle();
  mirror({ push: true });
  return true;
}

/* ---------------------------------- the address ------------------------------- */

const keptRoutes = () => {
  try { return JSON.parse(localStorage.getItem(ROUTES_KEY) || '{}') || {}; } catch { return {}; }
};

/** The address mirrors the windows in sight and their routes; `push` makes it a step Back undoes. */
function mirror({ push = false } = {}) {
  if (!windows) return;
  const { layout } = windows;
  const shown = visibleOf(layout).map((module) => ({ module, route: wins.get(module)?.route ?? startRoutes.get(module) ?? '' }));
  const query = encodeWindows(shown, layout.focus);
  const url = `${HOME}${query}${perfShown() ? `${query ? '&' : '?'}perf` : ''}`;
  try {
    const routes = keptRoutes();
    for (const win of wins.values()) routes[win.module] = win.route;
    localStorage.setItem(ROUTES_KEY, JSON.stringify(routes));
  } catch { /* only a convenience */ }
  // After a layer closed on its own (a page's window, Settings) has taken its entry in the history
  // back: written before, Back would come to that entry (suite-core ui.js backLayer).
  afterBackLayers(() => {
    if (url === window.location.pathname + window.location.search) return;
    if (push) window.history.pushState(null, '', url);
    // A layer open keeps its entry's mark: Back still closes it.
    else window.history.replaceState(window.history.state?.kitLayer ? window.history.state : null, '', url);
  });
}

/** Each module named to its route: a window made already goes there, one to make opens there. */
function routeTo(wanted) {
  for (const { module, route } of wanted) {
    const win = wins.get(module);
    if (!win) startRoutes.set(module, route);
    else if (route !== win.route) go(win, route);
  }
}

/**
 * Whether a layer of the kit (Settings, a page's window) is open or taking its entry in the history
 * back (suite-core ui.js backLayer): then the step of the history is the layer's, and its own
 * listener closes it while the windows under it stay. That listener should be heard first and stop
 * the rest, but a browser may call the page's listeners in the order they were added, and the
 * shell's came first: the route a module had just taken ("Open the project" after an import in
 * its Settings) was undone by the address before the layer.
 */
function layerStep() {
  const layers = window[Symbol.for('cronum.backLayers')];
  return Boolean(layers?.backing || layers?.open?.length);
}

/** The windows an address names, shown with their routes (Back, Forward). */
function restore({ wins: wanted, focus }) {
  if (!wanted.length) return;
  routeTo(wanted);
  const modules = wanted.map((w) => w.module);
  for (const name of modules) if (pageNamed(name)) placed.add(name);
  const shown = visibleOf(windows.layout);
  const same = shown.length === modules.length && modules.every((m) => shown.includes(m));
  if (same) windows.focus(focus);
  else if (shown.length <= 1 && modules.length === 1) windows.show(focus);
  else windows.set(layoutWith(windows.layout, modules, focus));
  settlePages();
  used.set(focus, ++usedTick);
  paintRail();
  paintTitle();
}

function paintTitle() {
  const module = windows?.layout.focus;
  const win = wins.get(module);
  let title = null;
  try { title = win?.handle?.title?.() || null; } catch { title = null; }
  document.title = module ? `${title || nameOf(module)} · ${APP.name}` : APP.name;
}

/* ----------------------------------- the rail --------------------------------- */

const rail = {
  // On a phone, the module in sight's drawer (its lists, notebooks, projects): its own ☰ gives way
  // to this one, beside Work's brand (shell.css).
  menu: el('button', { type: 'button', class: 'cw-rail__button cw-rail__menu', onClick: () => openDrawer() }, icon('menu')),
  brand: el('span', { class: 'cw-rail__brand', role: 'img' }),
  live: el('span', { class: 'kit-live cw-rail__live', 'data-state': 'closed', role: 'status' }),
  modules: el('div', { class: 'cw-rail__modules', role: 'group' }),
  layouts: el('div', { class: 'cw-rail__layouts' }),
  // The views: one button, the picture of the layout in sight, that opens their panel (pickView).
  views: el('button', {
    type: 'button', class: 'cw-rail__button cw-rail__views', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onClick: () => pickView(rail.views),
  }),
  // The daily summary's day (/today/), over the calendar; on a phone, beside it in the bar. Only
  // where the host has the summary (`host.day`). Pressed, it opens in its window, as a notice does.
  day: el('a', { class: 'cw-rail__button cw-rail__day', hidden: true, 'aria-expanded': 'false', onClick: (ev) => pressPage(ev, dayPage) }, icon('sun')),
  // Croc's door, just before the daily summary's sun, for whoever has Croc on (followKey, below): it glows while a key waits.
  key: el('button', { type: 'button', class: 'cw-rail__button cw-rail__key', hidden: true, 'aria-expanded': 'false', onClick: (ev) => pressKey(ev) }, keyholeIcon()),
  // The host's calendar (its own page, /calendar/), over Settings; on a phone, beside it in the bar.
  // Pressed, it opens in a window of its own (openPage); with a key held, as a link.
  calendar: el('a', { class: 'cw-rail__button cw-rail__calendar', hidden: true, 'aria-expanded': 'false', onClick: (ev) => pressPage(ev, calendar) }, icon('calendar')),
  settings: el('button', { type: 'button', class: 'cw-rail__button cw-rail__settings', onClick: () => moduleSettings() }, icon('sliders')),
};

/**
 * A layout's picture on the rail, drawn on the kit's icon: its frame, a line between two columns
 * and one across a column of two. Four columns get a wider frame, as the kit's layouts had.
 */
function viewIcon(shape) {
  const picture = icon('layout-1');
  const [x0, x1] = shape.length > 3 ? [3, 21] : [4, 20];
  const step = (x1 - x0) / shape.length;
  const at = (n) => Math.round(n * 100) / 100;
  let d = `M${x0 + 1} 4h${x1 - x0 - 2}a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H${x0 + 1}a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z`;
  shape.forEach((stack, i) => {
    if (i) d += `M${at(x0 + step * i)} 4v16`;
    if (stack === 2) d += `M${at(x0 + step * i)} 12h${at(step)}`;
  });
  picture.querySelector('path').setAttribute('d', d);
  return picture;
}

/** A view's picture in the rail's panel: each window a box of its own, as the desk shows them. */
function viewPicture(shape) {
  const [width, height, gap] = [32, 24, 2];
  const across = (width - 2 - gap * (shape.length - 1)) / shape.length;
  const boxes = shape.flatMap((stack, i) => {
    const down = (height - 2 - gap * (stack - 1)) / stack;
    return Array.from({ length: stack }, (_, row) => svgNode('rect', {
      x: 1 + i * (across + gap), y: 1 + row * (down + gap), width: across, height: down, rx: 2,
    }));
  });
  return svgNode('svg', { class: 'cw-views__shape', viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' }, boxes);
}

/** A keyhole: a circle with a tapered slot below it, drawn on the kit's icon as viewIcon does. */
function keyholeIcon() {
  const svg = icon('notes');
  svg.querySelector('path').setAttribute('d', 'M15.2 14.1A6 6 0 1 0 8.8 14.1L7.5 21h9z');
  return svg;
}

/** The modules, most recently used first, then as the host lists them. */
const byUse = () => mounts().sort((a, b) => (used.get(b) ?? -1) - (used.get(a) ?? -1));

/** A view of the rail's panel: the windows slide and grow from where they were to it (windows.js columns). */
function setLayout(view) {
  steer(() => windows.columns(view.shape, byUse()));
  paintRail();
  mirror({ push: true });
}

/**
 * The rail's views (places.js VIEWS) in a small panel beside its button: a picture of each, in rows
 * of one, two, three and four windows, the one in sight marked and focused. One the desk is too
 * narrow for (fitColumns) is there, dimmed, and says so instead of squeezing into another shape.
 * A second press of the button closes it.
 */
function pickView(anchor) {
  if (anchor.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    return;
  }
  const current = viewOf(windows.layout);
  const views = viewsFor(mounts().length, fitColumns(desk.clientWidth));
  const rows = [...new Set(views.map((view) => view.windows))].map((count) => el('div', { class: 'cw-views__row' },
    views.filter((view) => view.windows === count).map((view) => {
      const name = t(`shell.layout.${view.id}`);
      const words = view.fits ? name : t('shell.layout.tight', { name });
      return el('button', {
        type: 'button', class: 'cw-views__pick', role: 'menuitem', tabindex: '-1', 'data-view': view.id, title: words, 'aria-label': words,
        ...(view.id === current ? { 'aria-current': 'true' } : {}),
        ...(view.fits ? {} : { 'aria-disabled': 'true' }),
        onClick: () => {
          if (!view.fits) return;
          closeMenu();
          setLayout(view);
        },
      }, viewPicture(view.shape));
    })));
  const box = anchor.getBoundingClientRect();
  const node = menu(anchor, [], {
    at: { x: box.right + 8, y: box.top },
    body: el('div', { class: 'cw-views' }, el('div', { class: 'cw-views__title', text: t('shell.layouts') }), rows),
  });
  node.querySelector('[aria-current="true"]')?.focus();
  window.addEventListener('blur', () => { if (node.isConnected) closeMenu(); }, { once: true });
}

/** A module chosen on the rail: its window, in the column in use when it isn't in sight. */
function choose(module) {
  closePages();
  perf.mark('cw:switch');
  steer(() => {
    if (visibleOf(windows.layout).includes(module) && !phone.matches) windows.focus(module);
    else windows.show(module);
    windowOf(module);
  });
  used.set(module, ++usedTick);
  perf.switched(module);
  paintRail();
  paintTitle();
  mirror({ push: true });
}

/**
 * The arrow on a window's head: what this window shows, of every module and the host's pages. A
 * press in a frame says nothing to this page, which only loses the focus: that closes the menu too.
 */
function pickFor(module, anchor) {
  if (anchor.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    return;
  }
  const options = pickerOptions({
    modules: mounts(), pages: offeredPages().map((page) => page.win), layout: windows.layout, showing: module,
  });
  const node = menu(anchor, options.map((option) => {
    if (option === 'separator') return option;
    const page = pageNamed(option.name);
    return {
      label: nameOf(option.name),
      ...(page ? { iconName: page.iconName } : { image: byMount.get(option.name).icon }),
      current: option.current,
      onClick: () => showIn(module, option.name),
    };
  }));
  const rows = node.querySelectorAll('[role="menuitem"]');
  options.filter((option) => option !== 'separator').forEach((option, i) => {
    rows[i].dataset.option = option.name;
    if (option.elsewhere) rows[i].append(el('span', { class: 'kit-menu__end cw-pick__note', text: t('shell.pick.elsewhere') }));
  });
  // The kit measured it without those words: as wide as it is now, and still on the screen.
  node.style.width = 'max-content';
  const over = node.getBoundingClientRect().right - (window.innerWidth - 8);
  if (over > 0) node.style.left = `${parseFloat(node.style.left) - over}px`;
  window.addEventListener('blur', () => { if (node.isConnected) closeMenu(); }, { once: true });
}

/** Window `target` shows `wanted` now; if another window shows it, the two trade places. */
function showIn(target, wanted) {
  if (target === wanted) return;
  closePages();
  if (pageNamed(wanted)) placed.add(wanted);
  // Maximized it stays so, with what it shows now.
  const whole = windows.maximized === target;
  if (whole) windows.maximize(null, { fade: false });
  perf.mark('cw:switch');
  steer(() => {
    windows.set(showInstead(windows.layout, target, wanted));
    windowOf(wanted);
  });
  if (whole) windows.maximize(wanted, { fade: false });
  used.set(wanted, ++usedTick);
  perf.switched(wanted);
  paintRail();
  paintTitle();
  mirror({ push: true });
  wins.get(wanted)?.head.focus({ preventScroll: true });
}

/** The rail, drawn again with the language or the windows: only attributes and texts change. */
function paintRail() {
  if (!windows) return;
  const { layout } = windows;
  const shown = visibleOf(layout);
  for (const button of rail.modules.children) {
    const module = button.dataset.pick;
    button.setAttribute('aria-current', module === layout.focus ? 'true' : 'false');
    button.toggleAttribute('data-shown', shown.includes(module));
    button.title = nameOf(module);
  }
  paintViews();
  rail.modules.setAttribute('aria-label', t('kit.modules.rail'));
  rail.day.title = t('today.title');
  rail.day.setAttribute('aria-label', rail.day.title);
  nameKey();
  rail.calendar.title = t('kit.calendar.title');
  rail.calendar.setAttribute('aria-label', rail.calendar.title);
  // A page with a place on the desk: its button says so, as a module in sight is marked.
  for (const page of pageWindows) page.button()?.setAttribute('aria-pressed', String(shown.includes(page.win)));
  paintPageWindows();
  rail.settings.title = t('kit.account.settings');
  rail.settings.setAttribute('aria-label', rail.settings.title);
  rail.menu.setAttribute('aria-label', t('kit.menu'));
  paintLive(rail.live, hub.state);
}

/**
 * The views' button: the layout in sight, drawn again only when its shape changes, and named. Each
 * time the windows are placed (windows.js `onLayout`: a view chosen, a window carried, a narrower
 * or wider desk), and with the rest of the rail.
 */
function paintViews() {
  if (!windows) return;
  const { layout } = windows;
  const shape = layout.cols.map((col) => col.wins.length);
  if (rail.views.dataset.shape !== shape.join('')) {
    rail.views.dataset.shape = shape.join('');
    clear(rail.views).append(viewIcon(shape.length ? shape : [1]));
  }
  const view = viewOf(layout);
  rail.views.title = view ? t('shell.layouts.now', { name: t(`shell.layout.${view}`) }) : t('shell.layouts');
  rail.views.setAttribute('aria-label', rail.views.title);
}

function drawRail(host) {
  rail.brand.setAttribute('aria-label', host.name || APP.name);
  clear(rail.brand).append(el('img', { src: host.icon || APP.icon, alt: '', width: 30, height: 30 }));
  // Each button knows its module by `data-pick`: `data-module` is a window's, where its sheet applies.
  clear(rail.modules).append(...mounts().map((module) => {
    const entry = byMount.get(module);
    return el('button', {
      type: 'button', class: 'cw-rail__module', 'data-pick': module,
      style: entry.color ? `--module: ${entry.color}` : null, onClick: () => choose(module),
    }, el('img', { src: entry.icon, alt: '', width: 26, height: 26 }), el('span', { class: 'cw-rail__name', text: entry.name }));
  }));
  const count = mounts().length;
  clear(rail.layouts).append(rail.views);
  rail.layouts.hidden = count < 2;
  paintPageButtons(host);
  clear(railNode).append(
    el('div', { class: 'cw-rail__top' }, rail.menu, rail.brand, rail.live),
    rail.modules,
    rail.layouts,
    el('div', { class: 'cw-rail__foot' }, rail.key, rail.day, rail.calendar, rail.settings));
  paintRail();
  followKey();
}

/**
 * The host's answer as the rail reads it: the daily summary's button only for whoever keeps it
 * (Settings › Modules, its switch «Daily summary», `day_shown`). Without it a notice still opens the day, in place.
 */
const railHost = (answer) => {
  const host = answer.host || {};
  return answer.day_shown === false ? { ...host, day: null } : host;
};

/**
 * The buttons of the host's pages: the day's where the host has the daily summary (and the
 * person keeps it), and the calendar's for whoever turned it on (Settings › Modules): the host
 * says its page only to them.
 */
function paintPageButtons(host) {
  if (host.day) rail.day.setAttribute('href', host.day);
  rail.day.hidden = !host.day;
  if (host.calendar) rail.calendar.setAttribute('href', host.calendar);
  rail.calendar.hidden = !host.calendar;
  if (!host.calendar) dropPage(calendar);
  dropOff();
  followKey();
}

/* ------------------------------- Croc's keyhole ------------------------------- */

/**
 * Croc's door. Croc (a game whose padlocks open with keys earned by finishing real work, one a day
 * at most) is no module on the rail: whoever has it on sees a keyhole just before the sun and the calendar,
 * and pressed it opens Croc over the desk as the calendar opens, and closes whole (`crocPage`). It
 * glows while a key waits: asked when the modules are drawn, each time the page comes back in sight
 * and every minute while it is (`GET /croc/api/keys` → `{ waiting: n }`, places.js `askKeys`). With
 * Croc off nothing is asked: Work's open-source copies have no Croc.
 */
let keyAsking = false;
/** Counts the questions and the presses, so an answer that was on its way before one is dropped. */
let keyTurn = 0;

let crocOn = false;
const hasCroc = () => crocOn;
/** Its name on the rail: Croc, or that it has something for you while it glows. */
function nameKey() {
  rail.key.title = rail.key.classList.contains('cw-rail__key--lit') ? t('shell.croc.key') : 'Croc';
  rail.key.setAttribute('aria-label', rail.key.title);
}
/** Croc among the modules someone uses: it has its door, and no place among the others (`byMount`). */
const takeModule = (m) => { if (m.mount === CROC) crocOn = true; else byMount.set(m.mount, m); };

/** The door once the modules are known: with Croc, there and asked at once; without, gone. */
function followKey() {
  rail.key.hidden = !hasCroc();
  if (hasCroc()) {
    askKey();
    return;
  }
  keyTurn += 1;
  rail.key.classList.remove('cw-rail__key--lit');
  nameKey();
  if (crocPage.node) dropPage(crocPage);
}

async function askKey() {
  if (!hasCroc() || document.visibilityState !== 'visible' || keyAsking) return;
  keyAsking = true;
  const turn = ++keyTurn;
  const waiting = await askKeys((...args) => fetch(...args));
  keyAsking = false;
  if (turn !== keyTurn || !hasCroc()) return;
  rail.key.classList.toggle('cw-rail__key--lit', waiting);
  nameKey();
}

/** The door pressed: Croc's window, or put away if it is open. Whatever was waiting, the game collects. */
function pressKey(ev) {
  keyTurn += 1;
  rail.key.classList.remove('cw-rail__key--lit');
  nameKey();
  pressPage(ev, crocPage);
}

/* --------------------------- the host's pages in a window --------------------------- */

/**
 * Chosen with the arrow on a window's head, a page has a place on the desk like a module's (windowOf,
 * pageInPlace): asking for it goes there, it stays when something in it is pressed, and Escape is
 * nothing to it. A phone has no arrow: there, and without a place, it is the window below.
 *
 * A page of the host's own in a window of its own over the desk, one at a time: the calendar
 * (/calendar/, its button on the rail) and the day's (/today/: what to do today and what was done,
 * its sun on the rail, and what the daily summary's notices and Settings › Daily summary open,
 * `open('/today/?v=done')`). Each grows out of its button and, closed (its ×, Escape, the button
 * again, or a module chosen), shrinks back into it; with no button, it rises in place and sinks back.
 * Its page stays in the frame while the shell is open, so it opens again where it was; an item
 * pressed in it opens in its module's window. On a phone it takes the whole screen, the bar above
 * giving way, and in Work's app going back never leaves it (`pagesChanged`): its × closes it, and so
 * does Android's back.
 */
const PAGE_MS = 280;
const PAGE_EASE = 'cubic-bezier(.32, .72, 0, 1)';   // the kit's --kit-slide, as the windows'
const motion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A page's window: `win` names it in a layout (none: it can't be chosen for one), `kind` its class (`cw-cal`), `button` where it grows from, `src` its page. */
const pageWindow = ({ win = null, kind, iconName, title, button = () => null, src, gone = false }) => ({
  win, kind, iconName, title, button, src, gone, node: null, frame: null, name: null, close: null, shown: false, fades: 0, layer: null,
});
const calendar = pageWindow({
  win: 'calendar', kind: 'cal', iconName: 'calendar', title: () => t('kit.calendar.title'),
  button: () => rail.calendar, src: () => rail.calendar.getAttribute('href'),
});
// The day's window is named as Settings names the daily summary, and grows out of its button on
// the rail; without the button (a host with no summary) it rises in place, and a notice still opens it.
const dayPage = pageWindow({
  win: 'today', kind: 'day', iconName: 'sun', title: () => t('today.title'),
  button: () => (rail.day.hidden ? null : rail.day), src: () => DAY_PAGE,
});
// Croc, from its door. It keeps nothing once closed, unlike the other two (`gone`): the frame goes, and its music with it.
const crocPage = pageWindow({
  kind: 'croc', iconName: 'keyhole', title: () => 'Croc',
  button: () => (rail.key.hidden ? null : rail.key), src: () => `/${CROC}/`, gone: true,
});
const pageWindows = [calendar, dayPage, crocPage];

/**
 * How much each module is used, for /admin › Usage (suite-core metrics-beat.js): the module in use is
 * the page over the desk, if one is shown (Croc's by its path), else the focused window; each one
 * brought into use is an opening. Only names and seconds: nothing of what is in them.
 */
let usageBeat = null;
let inUse = null;
const usingNow = () => {
  const page = pageWindows.find((p) => p.shown);
  return page ? page.win || (page === crocPage ? CROC : null) : windows?.layout.focus ?? null;
};
function noteUse() {
  const now = usingNow();
  if (now && now !== inUse) usageBeat?.opened(now);
  inUse = now;
}
/** The page a layout's name is, or null: a module's. */
function pageNamed(name) {
  return pageWindows.find((page) => page.win === name) ?? null;
}
/** The pages the arrow offers: those with their button on the rail. */
const offeredPages = () => pageWindows.filter((page) => {
  const button = page.button();
  return page.win && button && !button.hidden;
});

/**
 * The shell's theme and look on a page in its frame: as it opens, each time its page loads (it
 * read its own, this browser's, which the person's choice on another device may not be yet), and
 * whenever they change here, in Settings or with the system's.
 */
function copyLook(frame) {
  try {
    const root = frame?.contentDocument?.documentElement;
    if (!root) return;
    for (const name of PAINT_ATTRIBUTES) {
      const value = document.documentElement.getAttribute(name);
      if (value == null) root.removeAttribute(name);
      else if (root.getAttribute(name) !== value) root.setAttribute(name, value);
    }
  } catch { /* still loading: copied once it has loaded */ }
}
new MutationObserver(() => {
  for (const page of pageWindows) copyLook(page.frame);
  for (const name of placed) copyLook(wins.get(name)?.frame);
}).observe(document.documentElement, { attributes: true, attributeFilter: PAINT_ATTRIBUTES });

/** The host's pages the shell opens in their window: the day's, and the calendar's while its button is on the rail. */
const hostPages = () => [DAY_PAGE, rail.calendar.hidden ? null : rail.calendar.getAttribute('href'), hasCroc() ? `/${CROC}/` : null].filter(Boolean);

/** A page of the host's to open in its window (`/today/?v=done`, a whole URL of the site too): → { page, src }, or null. */
function hostPage(target) {
  if (typeof target !== 'string') return null;
  const found = hostPageOf(target, hostPages(), window.location.origin);
  if (!found) return null;
  return { page: found.page === DAY_PAGE ? dayPage : found.page === `/${CROC}/` ? crocPage : calendar, src: found.src };
}

/** A page's button on the rail (the day's, the calendar's): its window, or put away if it is open. */
function pressPage(ev, page) {
  if (ev.button > 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  ev.preventDefault();
  if (page.shown) closePage(page);
  else showPage(page);
}

/** A page asked for: its place on the desk, if it has one and this isn't a phone; else its window over the desk. */
function showPage(page, src = null) {
  if (phone.matches || !visibleOf(windows.layout).includes(page.win)) {
    openPage(page, src);
    return;
  }
  closePages();
  focusOn(page.win);
  const { frame } = wins.get(page.win);
  if (src && frame) goPage(frame, src);
}

/** The page's window, made the first time it opens, on `src`. */
function pageNode(page, src) {
  if (page.node) return page.node;
  const name = el('span', { class: 'cw-win__name' });
  const close = el('button', { type: 'button', class: 'cw-win__max cw-page__close', onClick: () => closePage(page) }, icon('x'));
  const frame = el('iframe', { class: 'cw-win__frame', src });
  const node = el('section', { class: `cw-win cw-page cw-${page.kind}`, hidden: true },
    el('header', { class: 'cw-win__head' }, el('span', { class: 'cw-win__icon', 'aria-hidden': 'true' }, page.iconName === 'keyhole' ? keyholeIcon() : icon(page.iconName)), name, close),
    el('div', { class: 'cw-win__body' }, frame));
  node.inert = true;
  node.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closePage(page); });
  frame.addEventListener('load', () => watchPage(page, frame));
  // Put away (its sinking done, or at once): the phone's bar comes back if no other is in sight.
  new MutationObserver(pageGone).observe(node, { attributes: true, attributeFilter: ['hidden'] });
  if (page.gone) new MutationObserver(() => { if (node.hidden && !page.shown && page.node === node) dropPage(page); }).observe(node, { attributes: true, attributeFilter: ['hidden'] });
  Object.assign(page, { node, frame, name, close });
  paintPageWindow(page);
  desk.after(node);
  return node;
}

/** Their heads' texts, in the language of the moment. */
function paintPageWindows() {
  for (const page of pageWindows) paintPageWindow(page);
  for (const win of wins.values()) {
    paintPick(win);
    if (!placed.has(win.module)) continue;
    const title = nameOf(win.module);
    win.name.textContent = title;
    win.node.setAttribute('aria-label', title);
    if (win.frame) win.frame.title = title;
  }
}

/** The arrow's words, in the language of the moment; with nothing else to choose, no arrow. */
function paintPick(win) {
  const title = t('shell.pick.title');
  win.pick.title = title;
  win.pick.setAttribute('aria-label', title);
  win.pick.hidden = mounts().length + offeredPages().length < 2;
}

function paintPageWindow(page) {
  if (!page.node) return;
  const title = page.title();
  page.node.setAttribute('aria-label', title);
  page.name.textContent = title;
  page.frame.title = title;
  page.close.title = t('kit.close');
  page.close.setAttribute('aria-label', page.close.title);
}

/**
 * A page, each time it loads: Escape closes its window, and a link in it to Work (an item's,
 * `../?w=tasks:…`), to a module or to another of the host's pages opens there instead, its window
 * closing; Work's own mark, with nothing named, only closes it. In its place on the desk
 * (`inPlace`) it stays: a press in it makes it the window in use, and what opens from it goes to
 * another window, as from a module.
 */
function watchPage(page, frame, { inPlace = false } = {}) {
  let doc;
  try { doc = frame.contentDocument; } catch { return; }
  if (!doc) return;
  copyLook(frame);
  const from = inPlace ? page.win : null;
  if (inPlace) doc.addEventListener('pointerdown', () => focusOn(page.win), true);
  else doc.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !doc.querySelector('dialog[open]')) closePage(page); });
  doc.addEventListener('click', (ev) => {
    const a = ev.target.closest?.('a[href]');
    if (!a || ev.defaultPrevented || ev.button > 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    let url;
    try { url = new URL(a.href); } catch { return; }
    if (url.origin !== window.location.origin) return;
    if (url.pathname === '/' || url.pathname === '/w/') {
      ev.preventDefault();
      const wanted = decodeWindows(url.search, mounts());
      closePage(page);
      const first = wanted.wins.find((w) => w.module === wanted.focus) || wanted.wins[0];
      if (first) open(first, { from });
      return;
    }
    if (!placeOf(url.href, mounts(), window.location.origin) && !hostPage(url.href)) return;
    ev.preventDefault();
    open(url.pathname + url.search + url.hash, { from });
  }, true);
}

/**
 * A page's frame at `src`, its window made already: a page that is already the one asked is
 * told (`cw-open`: the day's shows the view asked and asks again, a notice having come), and
 * any other loads anew.
 */
function goPage(frame, src) {
  if (!frame) return;
  const wanted = new URL(src, window.location.origin);
  let at = null;
  try { at = frame.contentWindow.location; } catch { at = null; }
  if (at && at.pathname === wanted.pathname) {
    try {
      const frameWin = frame.contentWindow;
      const detail = { url: wanted.pathname + wanted.search + wanted.hash, handled: false };
      frameWin.dispatchEvent(new frameWin.CustomEvent('cw-open', { detail }));
      if (detail.handled || at.search === wanted.search) return;
    } catch { /* still loading: loaded anew below */ }
  }
  frame.src = wanted.pathname + wanted.search + wanted.hash;
}

/**
 * The button turning into the window, or the window back into the button, as a view transition
 * (shell.css `cw-cal`): the box grows or shrinks between the two while one fades into the other,
 * each drawn at its own size, never stretched. `change` shows or hides the window. False for a
 * page with no button, where the browser has none, or with less motion asked for, and wherever a
 * page doesn't grow out of its button (`growsOut`).
 */
function fadePage(page, change, { opening }) {
  const button = growsOut() ? page.button() : null;
  if (!button || !motion() || typeof document.startViewTransition !== 'function') return false;
  const root = document.documentElement;
  const name = `cw-${page.kind}`;
  const fade = `data-cw-${page.kind}-fade`;
  const [from, to] = opening ? [button, page.node] : [page.node, button];
  const mine = ++page.fades;
  to.style.viewTransitionName = '';
  from.style.viewTransitionName = name;
  root.setAttribute(fade, '');
  let fading;
  try {
    fading = document.startViewTransition(() => {
      from.style.viewTransitionName = '';
      to.style.viewTransitionName = name;
      change();
    });
  } catch {
    from.style.viewTransitionName = '';
    root.removeAttribute(fade);
    change();
    return true;
  }
  // Skipped (another transition under way), its drawing never comes: nothing to say of it.
  fading.ready?.catch?.(() => {});
  fading.finished.catch(() => {}).then(() => {
    if (mine !== page.fades) return;   // a newer one has them
    to.style.viewTransitionName = '';
    root.removeAttribute(fade);
  });
  return true;
}

/**
 * Whether a page's window grows out of its button as a view transition (fadePage). Not on a phone:
 * the bar with the button gives way while a page is in sight, so there is nothing to grow from,
 * and the window rises in place as it did before the button. Nor while the shell starts
 * (`starting`, a notice's `/?open=`): the navigation that brought it may still be running its own
 * transition (the kit's `@view-transition`), which Chromium answers by skipping ours. In Work's app
 * on an iPhone, the summary opened from the evening notice left Tasks' window under it blank once
 * it closed, its ☰ opening nothing, and these transitions were what had changed.
 */
let starting = true;
const growsOut = () => !starting && !phone.matches;

/** From the button's box to the window's, or for a page with none (or on a phone), a rise in place (null: no motion). */
function pageFrames(page, node) {
  if (!motion() || !node.animate) return null;
  const button = phone.matches ? null : page.button();
  if (!button) return [{ transform: 'translateY(14px) scale(.985)', opacity: 0 }, { transform: 'none', opacity: 1 }];
  const from = button.getBoundingClientRect();
  const to = node.getBoundingClientRect();
  if (!from.width || !to.width) return null;
  const shrunk = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  return [{ transform: shrunk, opacity: 0.2 }, { transform: 'none', opacity: 1 }];
}

/** A page in its window, at `src` (its own page by default); another page's window shown gives way at once. */
function openPage(page, src = null) {
  const button = page.button();
  if (button?.hidden) return;
  const at = src || page.src();
  if (!at) return;
  for (const other of pageWindows) if (other !== page) closePage(other, { quick: true });
  const made = Boolean(page.node);
  const node = pageNode(page, at);
  if (made) goPage(page.frame, at);
  if (page.shown) return;
  page.shown = true;
  // Back closes it, as its × does: on a phone it takes the screen, and Android's Back moved the
  // windows under it or left the app.
  page.layer = backLayer(() => { closePage(page, { back: true }); });
  pagesChanged();
  for (const running of node.getAnimations?.() || []) running.cancel();
  // Over the desk, under the banners.
  node.style.setProperty('--cw-page-top', `${desk.offsetTop}px`);
  // The page keeps the shell's theme and look, chosen meanwhile in Settings.
  copyLook(page.frame);
  button?.setAttribute('aria-expanded', 'true');
  const show = () => {
    if (!page.shown || page.node !== node) return;
    node.hidden = false;
    node.inert = false;
    tellShown(page.frame);
    page.close.focus({ preventScroll: true });
  };
  if (fadePage(page, show, { opening: true })) return;
  node.hidden = false;
  node.inert = false;
  tellShown(page.frame);
  const frames = pageFrames(page, node);
  if (frames) node.animate(frames, { duration: PAGE_MS, easing: PAGE_EASE });
  page.close.focus({ preventScroll: true });
}

/**
 * A page's window opened or closed.
 * - On a phone it takes the whole screen: the bar above gives way while one is in sight (shell.css,
 *   `data-page-open` on the body), set before its top is measured, taken off once it is put away
 *   (`pageGone`), not while it sinks. The bar's ☰ opened the drawer of the module under the page,
 *   out of sight, so the window closes with its × alone.
 * - Work's app on a phone is told (suite-core native.js `panel`): while one is open, the iPhone's
 *   swipe from the edge doesn't go back to what was open before (it took the day's window away to
 *   the module behind it), and Android's back closes the window (the app's `back`, where the shell
 *   starts). Told when it changes; a page loaded anew has none.
 */
let panelTold = false;
function pagesChanged() {
  noteUse();
  const open = pageWindows.some((page) => page.shown);
  if (open) document.body.setAttribute('data-page-open', '');
  else pageGone();
  if (open === panelTold) return;
  panelTold = open;
  postNative('panel', { open });
}

/** The phone's bar back once no page's window is in sight: closed, and done sinking (its `hidden`). */
function pageGone() {
  if (pageWindows.some((page) => page.shown || (page.node && !page.node.hidden))) return;
  document.body.removeAttribute('data-page-open');
}

/** The page asks what it missed while it was put away (public/js/calendar.js, today.js). */
function tellShown(frame) {
  try { frame.contentWindow?.dispatchEvent(new Event('cw-shown')); } catch { /* still loading: it asks itself */ }
}

/**
 * A page's window put away, back into its button or sinking in place; `quick`, at once (another page
 * opening). Its entry in the history goes with it, unless Back took it (`back`).
 */
function closePage(page, { quick = false, back = false } = {}) {
  if (!page.shown) return;
  const { node } = page;
  const button = page.button();
  page.shown = false;
  if (!back) page.layer?.close();
  page.layer = null;
  // Nothing goes on behind a page that keeps nothing: emptied now, and taken away once out of sight.
  if (page.gone && page.frame) page.frame.src = 'about:blank';
  // Another page opening (`quick`) tells the app itself, once it shows.
  if (!quick) pagesChanged();
  // The focus goes back to the button it came from, not to the page's start; on a phone, whose bar
  // with the button is still away while the window sinks, nowhere: never left in the window going.
  if (node.contains(document.activeElement) || document.activeElement === page.frame) {
    if (button?.getClientRects().length) button.focus({ preventScroll: true });
    else document.activeElement?.blur?.();
  }
  node.inert = true;
  button?.setAttribute('aria-expanded', 'false');
  if (quick) {
    for (const running of node.getAnimations?.() || []) running.cancel();
    node.hidden = true;
    return;
  }
  if (fadePage(page, () => { if (!page.shown && page.node === node) node.hidden = true; }, { opening: false })) return;
  const frames = pageFrames(page, node);
  if (!frames) {
    node.hidden = true;
    return;
  }
  const shrinking = node.animate(frames.reverse(), { duration: PAGE_MS, easing: PAGE_EASE, fill: 'forwards' });
  // Hidden once in its button (or a little after, in a tab whose animations wait), unless opened again.
  const gone = () => {
    if (page.shown || page.node !== node) return;
    node.hidden = true;
    shrinking.cancel();
  };
  shrinking.finished.then(gone, () => {});
  setTimeout(gone, PAGE_MS + 120);
}

/** Every page's window put away: a module chosen or opened, Back. */
function closePages() {
  for (const page of pageWindows) closePage(page);
}

/** The calendar turned off in Settings: its window goes with its button. */
function dropPage(page) {
  page.layer?.close();
  page.layer = null;
  page.node?.remove();
  Object.assign(page, { node: null, frame: null, name: null, close: null, shown: false });
  pagesChanged();
  const button = page.button();
  if (!button) return;
  button.style.viewTransitionName = '';
  button.setAttribute('aria-expanded', 'false');
}

/** How long signing out waits for a window to save and send what it has (`flush`). */
const FLUSH_WAIT_MS = 5000;

/**
 * Each window saves what was just done in it and sends what waits while there is a signal (its
 * handle's `flush`, where a module has one), FLUSH_WAIT_MS at most for each.
 */
function flushWindows() {
  return Promise.all([...wins.values()].map((win) => Promise.race([
    Promise.resolve().then(() => win.handle?.flush?.()).catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, FLUSH_WAIT_MS)),
  ])));
}

/**
 * Signing out, from the rail, Settings or a module's Settings (`signOut` in the registry, which its
 * kit calls). Each window first saves and sends what it has
 * (flushWindows); then the kit counts what still waits on this device in every module, open or not,
 * and asks before deleting it («Sign out anyway»), and without a signal deletes nothing and stays:
 * the session still counts at the server (suite-core signin.js). It went straight to signing out,
 * and lost every queue. A module passes what it clears of its own (`local`, `before`); that too only
 * once the server has heard.
 */
async function leave({ local = null, before = null } = {}) {
  await flushWindows();
  return signOutHere({
    local,
    ask: true,
    // Nobody shares the browser's push subscription here: it goes, so nothing says this device still
    // gets notices the server forgot; the same person signing in again gets them back (renewNotices).
    forgetPush: true,
    before: async () => {
      // A module's clean-up that fails doesn't keep anyone here: the kit empties every copy next.
      try { await before?.(); } catch { /* the device goes anyway */ }
      hub.stop();
      forgetStart();
    },
  });
}

/* ------------------------------- starting offline ------------------------------ */

/**
 * The installed app opened without a signal: the shell asks who is signed in and which modules
 * they use, and got neither, so it showed only an error and no module could open on what it had
 * kept. Now each start with a signal keeps both (only what the rail shows of the person, and the
 * modules' list), and a start without one puts the modules on from it; each module then opens on
 * its own copy and queues what is changed. Signing out, or a session that ended, forgets it.
 * A weak signal starts from it too, after a few seconds (starting.js), and is checked behind the
 * windows (afterCheck).
 */
const START_KEY = 'work.start';

function keptStart() {
  try { return readStartRecord(localStorage.getItem(START_KEY)); } catch { return null; }
}

function keepStart(person, answer) {
  const record = startRecord(person, answer);
  try {
    if (record) localStorage.setItem(START_KEY, JSON.stringify(record));
  } catch { /* private mode, or full: it starts with a signal only */ }
}

function forgetStart() {
  try {
    localStorage.removeItem(START_KEY);
    // When each module's copy was last refreshed (fresh.js): the next start refreshes them all.
    localStorage.removeItem(FRESH_KEY);
  } catch { /* private mode */ }
}

/**
 * The server's word after a start from what was kept (starting.js checkLater: a weak signal, or
 * none). The same person: the shell carries on with them, whole now (the start kept only what the
 * rail shows), keeps their copies up to date and catches up with their modules. Nobody (the session
 * ended) or someone else: the windows drew what was kept for whoever was here before, so the page
 * starts again without it, as a start with nothing kept, which waits for the server: the sign-in, or
 * the other person's own windows. Nothing is deleted on the way: each module's queue waits for its
 * own person (outbox.js `owner`), and only signing out empties the device; with the session ended,
 * each window first saves what was just done in it.
 */
async function afterCheck(person) {
  checking = null;
  if (person?.id != null && person.id === user?.id) {
    user = person;
    followTheme(user);
    followLanguage(user);
    keepFresh();
    refreshModules({ asStart: true });
    return;
  }
  forgetStart();
  if (!person) await flushWindows();
  window.location.reload();
}

/** The drawer of the module in sight, asked on its window's body (its kit answers, createShell `embedded`). */
function openDrawer(module = windows?.layout.focus) {
  wins.get(module)?.body.dispatchEvent(new CustomEvent(DRAWER_EVENT));
}

/**
 * The Settings of the window in use, at `start` if given: a framed module is asked with
 * `kit:settings` on its frame, a mounted one on its window's body, which its kit (createShell
 * `embedded`) answers. A window with no module in it yet gets the
 * account's Settings, the same in every module. With a newer copy in charge, the new version
 * first: the module's Settings are code it loads late.
 */
function moduleSettings(module = windows?.layout.focus, start = null) {
  if (laterCode()) return;
  const win = wins.get(module);
  // One of the host's pages has no Settings of its own either.
  if (!win || pageNamed(module)) { hostSettings(start); return; }
  if (win.frame) {
    try {
      const frameWin = win.frame.contentWindow;
      frameWin.dispatchEvent(new frameWin.CustomEvent(SETTINGS_EVENT, start ? { detail: { start } } : undefined));
    } catch {
      // Still loading, or not the site's: the account's Settings meanwhile.
      hostSettings(start);
    }
    return;
  }
  // A mounted module's kit (createShell `embedded`) opens its Settings on `kit:settings` at its
  // root, and says nothing back: asked so, the account's Settings would open over them too. Only a
  // window with no module in it (still mounting, or failed) gets the account's.
  if (!win.handle) { hostSettings(start); return; }
  win.body.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: { start, handled: false } }));
}

/** The account's Settings, the kit's own over the shell: profile, language and theme, the AI, plan… */
async function hostSettings(start = null) {
  if (laterCode()) return;
  const [{ openSettings }, config] = await Promise.all([
    import('../suite/settings.js'),
    api.get('/api/auth/config').catch(() => ({})),
  ]);
  openSettings({
    app: { ...APP, tagline: t('home.tagline') },
    user,
    config,
    start,
    live: { get state() { return hub.state; } },
    updates,
    applyTheme: (next) => theme.set(next),
    setLanguage: (lang) => language.set(lang),
    onUser: (next) => { user = next; },
    onSignOut: () => leave(),
  });
}

/**
 * Settings at a section for the start (SETTINGS_ASKED, back from the checkout): a module's, the
 * focused one's or else the first in sight, once it is mounted. The account's alone (hostSettings)
 * has no host's sections, Plan and Modules among them.
 */
async function settingsAt(start) {
  const module = [windows?.layout.focus, ...(windows ? visibleOf(windows.layout) : [])].find((name) => byMount.has(name));
  await wins.get(module)?.mounting;
  moduleSettings(module, start);
}

/**
 * The plans on offer in Settings › Plan (suite-core plan.js, `kit-plan__offer`), brought into sight
 * once painted, under what the plan includes and its usage, as Usage's "See plans" does: a link
 * came to buy. Nothing when none is offered (Pro for good, paid already) or Settings went. Settings
 * may still be loading: looked for a few seconds.
 */
async function plansInSight({ tries = 25, every = 200 } = {}) {
  for (let i = 0; i < tries; i += 1) {
    const offer = document.querySelector('body > .kit-settings-page .kit-plan__offer')?.closest('section');
    if (offer && !offer.hidden) {
      offer.scrollIntoView({ block: 'start', behavior: 'smooth' });
      offer.querySelector('button')?.focus({ preventScroll: true });
      return;
    }
    await new Promise((done) => setTimeout(done, every));
  }
}

/** The section SETTINGS_ASKED named, kept in this tab while a new account chooses its modules (/?modules). */
const SETTINGS_ASKED_KEY = 'work.settingsAsked';

function keepSettingsAsked() {
  if (!SETTINGS_ASKED) return;
  try { sessionStorage.setItem(SETTINGS_ASKED_KEY, SETTINGS_ASKED); } catch { /* private mode: Settings stays closed */ }
}

/** The section kept for this start, once: the start after the modules are chosen. */
function takeSettingsAsked() {
  try {
    const kept = sessionStorage.getItem(SETTINGS_ASKED_KEY);
    sessionStorage.removeItem(SETTINGS_ASKED_KEY);
    return kept;
  } catch { return null; }
}

/* -------------------------------- the founder's offer ------------------------------- */

/** Set in this tab when a new account is sent to choose its modules: its first start has no offer. */
const FIRST_START_KEY = 'work.firstStart';

function markFirstStart() {
  try { sessionStorage.setItem(FIRST_START_KEY, '1'); } catch { /* private mode: nothing kept */ }
}

/** Whether this is the start right after that, and it is one start only. */
function takeFirstStart() {
  try {
    const was = sessionStorage.getItem(FIRST_START_KEY) === '1';
    sessionStorage.removeItem(FIRST_START_KEY);
    return was;
  } catch { return false; }
}

/** Something else has the screen: a dialog (the shell's or a module's, framed or not), Settings, a page over the desk, or the page is out of sight. */
function pageBusy() {
  if (document.visibilityState !== 'visible' || settingsOver() || pageWindows.some((page) => page.shown)) return true;
  if (document.querySelector('dialog[open]')) return true;
  return [...wins.values()].some((win) => {
    try { return Boolean(win.frame?.contentDocument?.querySelector('dialog[open]')); } catch { return false; }
  });
}

/**
 * The founder's offer, once the windows are drawn and the page is free (suite-core plan.js
 * offerFounder says to whom, how often, and never in Work's app). Here in the shell, once a start,
 * so no module has it of its own.
 */
async function offerFounderWhenCalm() {
  if (!(await whenCalm(pageBusy)) || laterCode()) return;
  try {
    const { offerFounder } = await import('../suite/plan.js');
    await offerFounder({ user, busy: pageBusy });
  } catch (err) { console.error(err); }
}

/* ---------------------------------- starting ---------------------------------- */

/** What a layout may name on this screen: the modules and, wider than a phone, the pages on offer. */
const placeable = () => (phone.matches ? mounts() : [...mounts(), ...offeredPages().map((page) => page.win)]);

/** The layout to start with: the address's windows, else this device's of last time, else one or two. */
function firstLayout() {
  const names = placeable();
  const fromAddress = decodeWindows(window.location.search, names);
  routeTo(fromAddress.wins);
  // This device's layout of last time, the same for every width (windows.js keeps it, `work.layout`).
  let stored = null;
  try { stored = readLayout(localStorage, windows.screen, { modules: names }); } catch { stored = null; }
  const kept = keepAvailable(stored, names);
  if (fromAddress.wins.length) return startLayout(kept, fromAddress);
  if (kept) return kept;
  let last = null;
  try { last = localStorage.getItem('host.module'); } catch { /* private mode */ }
  const order = [...mounts()].sort((a, b) => (b === last) - (a === last));
  return layoutWith(null, order.slice(0, phone.matches ? 1 : Math.min(2, order.length)), order[0]);
}

/**
 * The modules this person uses, asked again (or `asking`, a question already on its way): the rail,
 * its layouts and a phone's tabs follow at once, and a module turned off leaves its window (dropOff).
 * Offline, everything stays as it was. `asStart`: the start's own answer, come late (a start from
 * what was kept), kept for the next start without a signal and its look painted, as start() does.
 * `look`: its look painted (the account changed: the look chosen on another device).
 * Before the server has said who is signed in, that is asked first: its answer asks for the modules.
 */
async function refreshModules({ asking = null, asStart = false, look = asStart } = {}) {
  if (checking) {
    checking.now();
    return;
  }
  let answer = null;
  try { ({ answer } = await (asking ?? hostModules({ fresh: true }))); } catch { return; }
  takeModules(answer, { asStart, look });
}

/**
 * An answer of the modules this person uses, as GET /api/modules gives it: the host's, or the one
 * Settings › Modules made on this device without a signal (the event's, below). The rail, its
 * layouts and a phone's tabs follow it at once, and a module turned off leaves its window.
 * `asStart` and `look` as refreshModules takes them.
 */
function takeModules(answer, { asStart = false, look = asStart } = {}) {
  if (!answer || !windows) return;
  if (asStart) keepStart(user, answer);
  if (look && answer.look) applyLook(answer.look);
  const host = railHost(answer);
  const now = (answer.modules || []).filter((m) => m.active);
  // One stays on (host.js): an answer with none changes nothing here.
  if (!now.length) return paintPageButtons(host);
  const before = mounts();
  byMount.clear();
  crocOn = false;
  for (const m of now) takeModule(m);
  if (before.join() === mounts().join()) return paintPageButtons(host);
  fresh?.follow();
  drawRail(host);
  windows.relabel();   // a phone's tabs, with a module turned on
  dropOff();
}

/** Settings over the windows (the kit's, on the page's body), where the modules are turned on and off. */
const settingsOver = () => Boolean(document.querySelector('body > .kit-settings-page'));
let settingsWatch = null;

/**
 * The windows of the modules no longer used go (windows.js drop), the others taking their room; a
 * page no longer on offer (the calendar turned off) leaves its place to a module not in sight, if
 * any. With Settings open, once it closes: they are under it, and a module's Settings goes with its window.
 */
function dropOff() {
  const stays = (name) => byMount.has(name) || offeredPages().some((page) => page.win === name);
  const off = [...new Set([...wins.keys(), ...visibleOf(windows.layout)])].filter((module) => !stays(module));
  if (!off.length) return;
  if (settingsOver()) {
    settingsWatch ??= new MutationObserver(() => {
      if (settingsOver()) return;
      settingsWatch.disconnect();
      settingsWatch = null;
      dropOff();
    });
    settingsWatch.observe(document.body, { childList: true });
    return;
  }
  for (const module of off) {
    const shown = visibleOf(windows.layout);
    const spare = pageNamed(module) && shown.includes(module) ? byUse().find((m) => !shown.includes(m)) : null;
    if (spare) windows.set(replaceIn(windows.layout, module, spare));
    placed.delete(module);
    windows.drop(module);
    wins.get(module)?.node.remove();
    wins.delete(module);
    used.delete(module);
    startRoutes.delete(module);
  }
  paintRail();
  paintTitle();
  mirror();
}

/**
 * What each module not on screen keeps on the device, up to date: opened later without a signal,
 * it shows what is, and nothing is edited from an old version. Its fresh.js (refreshDevice), not its
 * whole app; its main.js only for a module without one. Everything once after the start; then what
 * the live channel brings, and everything again only when it says it missed something (onResync):
 * back after a cut it repeats what was missed, so coming back to the page or the signal returning
 * asks nothing more. Only once the server has said who is signed in (a start from what was kept
 * waits for afterCheck): each copy is brought up to date for that person.
 */
function keepFresh() {
  renewNoticesSoon();
  fresh = keepCopiesFresh({
    hub, modules: mounts, onScreen, user: () => user,
    load: async (module) => {
      if (newCode.stale()) return null;
      try {
        const own = await import(`/${module}/js/fresh.js`);
        if (typeof own.refreshDevice === 'function') return own;
      } catch { /* a module without one */ }
      return SCOPED ? import(`/${module}/js/main.js`) : null;
    },
  });
  fresh.follow();
  fresh.afterStart({ drawn: drawnAtStart });
}

/**
 * Notices on this device again for whoever turned them on here, once the server has said who is
 * signed in: signing out lets go of the browser's subscription, a session closed from another device
 * takes its row, a push service may renew it. Nothing is asked: with the
 * permission still given it subscribes again; someone who never turned them on here gets none.
 * After the windows, and once per page.
 */
let noticesRenewing = false;
function renewNoticesSoon() {
  if (noticesRenewing || user?.id == null) return;
  noticesRenewing = true;
  const userId = user.id;
  setTimeout(() => {
    import('../suite/settings.js').then(({ renewNotices }) => renewNotices?.({ userId })).catch(() => {});
  }, 3000);
}

/**
 * GET /api/modules asked as the page starts, beside /api/auth/me, for startWith's question about
 * the modules: taken when it fits it (kept for this person, patient as it; nothing kept, as long as
 * it takes); not when someone had to sign in first (a 401 then), or for someone else than the
 * start kept. → { take(patience) }: its answer, or null to ask anew.
 */
function askModulesEarly(kept) {
  const limit = kept && AbortSignal.timeout ? CHECK_PATIENCE_MS : null;
  const asking = hostModules({
    fresh: true,
    ...(limit ? { fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(limit) }) } : {}),
  });
  asking.catch(() => {});
  let taken = false;
  return {
    take(patience) {
      if (taken || (kept && !patience)) return null;
      taken = true;
      return asking.then((got) => (got?.status === 401 ? hostModules({ fresh: true }) : got));
    },
  };
}

/** The person's own theme, chosen in Settings on any device, over this browser's of last time. */
function followTheme(person) {
  if (THEMES.includes(person?.theme) && person.theme !== themeChoice) theme.set(person.theme);
}

/** The person's own language, chosen in Settings on any device (`prefs.lang`), over this browser's of last time. */
async function followLanguage(person) {
  const lang = person?.prefs?.lang;
  if (typeof lang !== 'string' || !lang || lang === 'auto' || lang === savedLanguage() || lang === currentLanguage()) return;
  try { await language.set(lang); } catch (err) { console.error(err); }
}

async function start() {
  paintTheme();
  paintStatusBar();
  // This window is the shell's: a module's page loaded in it from now on comes back here (suite-core
  // native.js hostShellAddress).
  markShellWindow();
  // The page fitted to the part of the screen a phone's keyboard leaves, in a browser and installed
  // as the modules' own pages are (shell.css `data-kit-keyboard`): nobody did it in Work.
  fitToKeyboard();
  // The language of last time on this device, the person and their modules asked at once: one after
  // another they were two to four trips before anything was drawn.
  const speaking = loadLanguage(savedLanguage());
  const kept = keptStart();
  const early = askModulesEarly(kept);
  // Who is signed in and which modules they use. With a start kept on this device, a few seconds at
  // most, then the start of last time (keepStart), and the modules open on what each kept; the
  // server's answer is heard behind the windows (afterCheck). With nothing kept, as long as the
  // server takes: there is nothing to draw meanwhile (starting.js).
  const started = await startWith({
    kept,
    me: (options) => api.get('/api/auth/me', options),
    // Given up on after `patience`, where the browser can (AbortSignal.timeout): no answer, as offline.
    modules: (patience) => early.take(patience) ?? hostModules({
      fresh: true,
      ...(patience && AbortSignal.timeout ? { fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(patience) }) } : {}),
    }),
    // Nothing loads while someone signs in: the worker meanwhile, as before; its texts first.
    signIn: async () => { workerSoon(); await speaking; return signIn({ app: { ...APP, tagline: t('home.tagline') } }); },
    forget: forgetStart,
    // A 5xx (a deploy, the server in trouble) is no answer either, not the end of the start.
    isOffline: (err) => err instanceof Offline || err?.status >= 500,
    isExpired: (err) => err instanceof SessionExpired,
  });
  user = started.user;
  const { answer, fromKept } = started;
  await speaking;
  // The person's own theme, chosen in Settings on any device, over this browser's of last time.
  followTheme(user);
  // And their language, before any module starts in the shell's: on a new device the rail and
  // Projects spoke the browser's while Tasks, Notes and Next spoke the account's.
  await followLanguage(user);

  if (!answer) throw new Error('modules');
  // A new account chooses its modules first, then the questions of the first start (the home's).
  if (!fromKept && firstRun(answer)) {
    markFirstStart();
    keepSettingsAsked();
    window.location.replace('/?modules');
    return;
  }
  const firstStart = takeFirstStart();
  // The address's section of Settings, or the one it named before the first start.
  const keptSettings = takeSettingsAsked();
  const settingsAsked = SETTINGS_ASKED || keptSettings;
  // Back from the checkout: thanks, and the plan read again until it arrives (Settings › Plan, opened
  // below, repaints with it). Before the windows write the address over it.
  if (BILLING_BACK) (await import('../suite/plan.js')).billingReturn({ open: () => settingsAt('plan') });
  if (!fromKept) keepStart(user, answer);
  if (answer.look) applyLook(answer.look);
  for (const m of answer.modules || []) if (m.active) takeModule(m);
  if (!byMount.size) {
    keepSettingsAsked();
    window.location.replace('/?modules');
    return;
  }

  windows = createWindows(desk, {
    windowOf,
    onPause: (module, paused, how) => {
      if (how?.hidden) {
        if (paused) hidden.add(module);
        else hidden.delete(module);
        // Put away, its own live notices wait: fresh.js keeps its copy meanwhile, and once it is
        // back (after its resume) it hears one resync if it missed anything (live-hub.js hold).
        if (paused) hub.hold(module, true);
      }
      const handle = wins.get(module)?.handle;
      // How, both ways: only resized or carried (`{ resizing: true }`), a module needs read nothing again.
      const why = how && typeof how === 'object' ? how : { resizing: true };
      if (paused) handle?.pause?.(why);
      else handle?.resume?.(why);
      if (how?.hidden && !paused) hub.hold(module, false);
    },
    onShow: (module) => {
      hidden.delete(module);
      const win = wins.get(module);
      if (!win) return;
      if (!win.handle) mountWindow(win);
      else win.handle.resume?.();
    },
    onFocus: (module) => focused(module),
    onLayout: () => paintViews(),
    onEvict: (module) => unmountWindow(wins.get(module)),
    onGesture: (on) => perf.gesture(on),
    // A phone's tabs and the heads' labels: the modules of this person, by their names.
    modules: onDesk,
    nameOf,
    iconOf: (module) => byMount.get(module)?.icon || null,
  });
  agent = startLinkAgent({ listing: (module) => byMount.get(module), open });
  watchOwners();
  usageBeat = startUsageBeat({ current: usingNow });
  drawRail(railHost(answer));
  const layout = firstLayout();
  for (const name of visibleOf(layout)) if (pageNamed(name)) placed.add(name);
  windows.set(layout);
  // As windows.js placed them: on a phone's width only the focused one; the others, made here, stayed
  // in sight beside it, outside windows.js.
  for (const module of visibleOf(windows.layout)) windowOf(module);
  // The module in use at the start is one opened, for /admin › Usage.
  noteUse();
  // The windows in sight drawn: then, once the page is idle, the worker and the copies of the others.
  drawnAtStart = Promise.race([
    Promise.allSettled(visibleOf(layout).map((module) => wins.get(module)?.mounting)),
    new Promise((resolve) => { setTimeout(resolve, DRAWN_PATIENCE_MS); }),
  ]);
  drawnAtStart.then(workerSoon);
  used.set(layout.focus, ++usedTick);
  paintRail();
  paintTitle();
  mirror();
  hub.watch((state) => paintLive(rail.live, state));
  // The signal back: what came for the copies of the modules not on screen meanwhile (fresh.js signalBack).
  window.addEventListener('online', () => fresh?.signalBack());
  hub.watch((state) => { if (state === 'open') fresh?.signalBack(); });
  // Turned on or off, or put in another order, on another device: this one follows at once, and
  // paints the look chosen there. So do the person's theme and language chosen there, as the start
  // applies them: the modules in a window leave the page's to the shell. While the start's own
  // question is still out, its answer applies them (afterCheck).
  hub.onAccount(() => {
    refreshModules({ look: true });
    if (!checking) {
      followAccount({
        ask: () => api.get('/api/auth/me'),
        same: (person) => person?.id != null && person.id === user?.id,
        follow: (person) => { user = person; followTheme(user); return followLanguage(user); },
      });
    }
  });
  if (started.checked) keepFresh();
  else {
    // Started from what was kept, the server not heard yet: asked until it says (afterCheck), at
    // once when the signal is back or the live channel opens; never left as if offline for good.
    checking = checkLater({
      asking: started.later.me,
      ask: () => api.get('/api/auth/me', { patience: CHECK_PATIENCE_MS }),
      onAnswer: afterCheck,
      isExpired: (err) => err instanceof SessionExpired,
    });
    window.addEventListener('online', () => checking?.now());
    hub.watch((state) => { if (state === 'open') checking?.now(); });
  }
  // The person known, only their modules were slow: their answer when it comes.
  if (started.later.modules) refreshModules({ asking: started.later.modules, asStart: true });

  // The switches of Settings › Modules (settings.js): the modules and the calendar come and go at
  // once; turned on or off in another tab or device, by the live channel (hub.onAccount, below), and
  // when the page is back in sight, for whatever it missed while it had no channel. Settings sends
  // the modules as they are now with its event (modulesChanged), the device's own without a signal:
  // the rail follows them at once, as the theme is painted at once, and so does the next start
  // without a signal; the host is asked after, and with no signal nothing more changes (the rail
  // used to wait for the signal to come back).
  document.addEventListener('kit-modules', (ev) => {
    const given = ev.detail?.answer;
    if (Array.isArray(given?.modules) && given.modules.some((m) => m.active)) {
      if (user) keepStart(user, given);
      takeModules(given);
    }
    refreshModules();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    refreshModules();
    askKey();
  });
  setInterval(askKey, KEYS_EVERY_MS);
  // A link to one of the host's pages anywhere on the shell's page (a module's window, the day's
  // link in Settings): its window, never the page alone in place of the shell.
  document.addEventListener('click', (ev) => {
    if (ev.defaultPrevented || ev.button > 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = ev.target.closest?.('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const page = hostPage(a.href);
    if (!page) return;
    ev.preventDefault();
    showPage(page.page, page.src);
  });
  // A notice tapped with Work closed opens it at `/?open=<the module's address>`: that window, then
  // the address as the windows say.
  if (OPENING) open(OPENING);
  // A notice tapped with Work open (`notices`, heard from the page's first moment): those tapped
  // while the start waited, now, after it; from here on, as each comes.
  notices.ready(open);
  // Opened again from the icon, a shortcut or the start menu with Work already open, the browser
  // brings this window to the front (the manifest's `launch_handler`) and says what it was opened
  // for here: that, in its window (`/?open=…`, a module's address), and nothing for the start
  // itself, which the address already gave.
  let launched = OPENED_AT;
  window.launchQueue?.setConsumer?.((params) => {
    const url = params?.targetURL;
    if (typeof url !== 'string') return;
    // The launch that opened this page: its address said it already.
    const first = url === launched;
    launched = null;
    if (first) return;
    let at;
    try { at = new URL(url); } catch { return; }
    if (at.origin !== window.location.origin || (at.pathname === '/' && !at.search)) return;
    open(at.pathname + at.search + at.hash);
  });
  // What the start opened rose in place; from here on a page may grow out of its button (growsOut).
  starting = false;
  // Android's back in Work's app while a page's window is open (pagesChanged): that window closes.
  onNative('back', () => {
    const shown = pageWindows.find((page) => page.shown);
    if (shown) closePage(shown);
  });
  window.addEventListener('popstate', () => {
    if (layerStep()) return;
    closePages();
    restore(decodeWindows(window.location.search, placeable()));
  });
  // A framed module's link to another module's item (the kit's Linked row, OPEN_EVENT): here too.
  window.addEventListener(OPEN_EVENT, (ev) => {
    const detail = ev.detail || {};
    if (typeof detail.url !== 'string' || (!byMount.has(detail.mount) && !hostPage(detail.url))) return;
    detail.handled = true;
    const from = [...wins.values()].find((win) => win.frame?.contentWindow === detail.source)?.module ?? null;
    open(detail.url, { from });
  });
  // A framed module's Settings sending the person to another module's section: in its window.
  window.addEventListener(SETTINGS_GOTO_EVENT, (ev) => {
    const detail = ev.detail || {};
    if (!byMount.has(detail.mount) || typeof detail.start !== 'string') return;
    detail.handled = true;
    // Its window where it is: the module isn't taken to its home for its Settings.
    open({ module: detail.mount, route: null }).then(() => wins.get(detail.mount)?.mounting).then(() => moduleSettings(detail.mount, detail.start));
  });

  // One watch of new versions, for the whole of Cronum Work: the modules in it say nothing. Quietly
  // (suite-core 0.351.0): a new version comes in by itself while Work is out of sight with nothing
  // unsaved, and the notice shows only when asked in About or after a day without such a moment.
  updates = watchAppVersion({ app: APP, quietly: true, show: (id, options) => clear(banners).append(banner(options())) });
  // Settings at the section a link asked for, over the windows; back from the checkout, at Plan.
  if (BILLING_BACK) settingsAt('plan');
  else if (settingsAsked) settingsAt(settingsAsked).then(() => (settingsAsked === 'plan' ? plansInSight() : null));
  // Only with the server's own word on this start, and not over what the person came for.
  if (started.checked && !fromKept && answer.founder_offer && !OPENING && !BILLING_BACK && !firstStart && !settingsAsked) offerFounderWhenCalm();
  try { sessionStorage.removeItem(START_AGAIN_KEY); } catch { /* private mode */ }
  perf.ready();
  // Inside Work's app on a phone, the page is drawn and listens: the app's bridge (suite-core native.js),
  // once a page. A module's createShell says so on its own, but in Work it is mounted or framed and doesn't.
  nativeReady();
}

/**
 * Cronum Work's one service worker, at / (suite-core host.js `worker`): registered once the windows
 * in sight are drawn and the page is idle, so that its copy of every file (some 250 addresses) doesn't
 * share the network with the first module's code and data. It was on `load`, while the first module
 * loaded. While the start waits for a sign-in, or once it failed, as
 * soon as the page has loaded, as before.
 */
let workerAsked = false;
function workerSoon() {
  if (workerAsked || !('serviceWorker' in navigator)) return;
  workerAsked = true;
  const go = () => idle(() => { registerWorker(); });
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}

start().catch((err) => {
  console.error(err);
  workerSoon();
  // Nothing kept to draw from: an installed app has no reload button of its own. It tries again by
  // itself too, a little later each time, and as soon as the signal is back: a deploy's 5xx on a
  // first start left it there until someone pressed.
  clear(desk).append(el('div', { class: 'cw-failed' },
    el('p', { class: 'kit-error', text: t('errors.generic') }),
    el('button', { type: 'button', class: 'kit-btn kit-btn--primary', text: t('kit.shared.retry'), onClick: () => window.location.reload() })));
  startAgainSoon();
});

/** How long a start that failed waits before it tries again: twice as long each time in this tab, up to the last. */
const START_AGAIN_MS = [5000, 10000, 20000, 40000, 60000];
const START_AGAIN_KEY = 'work.startAgain';

function startAgainSoon() {
  let tries = 0;
  try { tries = Number(sessionStorage.getItem(START_AGAIN_KEY)) || 0; } catch { tries = 0; }
  const again = () => {
    try { sessionStorage.setItem(START_AGAIN_KEY, String(tries + 1)); } catch { /* private mode */ }
    window.location.reload();
  };
  window.addEventListener('online', again, { once: true });
  setTimeout(() => {
    if (navigator.onLine === false) return;   // the signal's return does it
    if (document.visibilityState === 'visible') again();
    else document.addEventListener('visibilitychange', again, { once: true });
  }, START_AGAIN_MS[Math.min(tries, START_AGAIN_MS.length - 1)]);
}
