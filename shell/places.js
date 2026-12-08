/**
 * Where things are in Cronum Work's one-document shell, as plain data: no page, no DOM, so node's
 * tests read it as the browser does (test/shell.test.js).
 *
 * - A module's **route** is its address after its base (suite-core mount.js): `list/12` in Tasks,
 *   `#/n/55` in Notes. Any `/<mount>/X` of the page is module `<mount>` at route `X`.
 * - The browser's address mirrors the windows in sight: `/w/?w=tasks:list/12|notes:%23/n/55`, each
 *   route encoded so that its own `#`, `&` or `|` can't end it, and `f=` naming the window with the
 *   focus when it isn't the first. Reading it back restores the windows and their routes.
 * - The layout is windows.js's (`{ cols: [{ w, wins: [module, module?] }], focus }`); opening
 *   something decides which window shows it (`decideOpen`).
 */

/** A module's mount, as the host names it (`notes`, `tasks`). */
export const MOUNT = /^[a-z][a-z0-9-]{1,30}$/;

/**
 * Each module's own sheets, those its public/index.html links after the kit's, served scoped to its
 * windows (`?scope=work`). A sheet missing here is missing in every window (test/shell.test.js).
 */
export const SHEETS = {
  tasks: ['css/styles.css'], projects: ['css/styles.css'], next: ['css/styles.css', 'css/panel.css'], notes: ['css/app.css'],
};

const REF = /^([a-z][a-z0-9-]{1,30}):([a-z][a-z0-9_]{0,30}):([A-Za-z0-9_-]{1,64})$/;

/** `tasks:task:389` → { module, kind, id }, or null (suite-core links.js names things so). */
export function parseRef(ref) {
  const m = REF.exec(String(ref ?? ''));
  return m ? { module: m[1], kind: m[2], id: m[3] } : null;
}

/**
 * A path of the page (`/notes/#/n/55`, `/tasks/list/12?x=1`, or a whole URL of `origin`) as the
 * module it belongs to and its route there; null for anything that isn't one of `mounts`.
 * @param {string} href
 * @param {Iterable<string>} mounts  the modules of this host
 * @param {string} [origin]          the page's, for a whole URL
 */
export function placeOf(href, mounts, origin = 'http://work.invalid') {
  let url;
  try { url = new URL(String(href), `${origin}/`); } catch { return null; }
  if (url.origin !== new URL(origin).origin) return null;
  const module = /^\/([a-z][a-z0-9-]{1,30})(?:\/|$)/.exec(url.pathname)?.[1];
  if (!module || ![...mounts].includes(module)) return null;
  const base = `/${module}/`;
  const rest = url.pathname.length > base.length ? url.pathname.slice(base.length) : '';
  return { module, route: rest + url.search + url.hash };
}

/** The host's day page (suite-core `day`, server/index.js): what to do today, and what was done. */
export const DAY_PAGE = '/today/';

/**
 * A page of the host's own that the shell shows in a window of its own over the desk (the day's,
 * `/today/`; the calendar's), from a path of the page or a whole URL of `origin`: → { page, src },
 * `src` its path with its query (`/today/?v=done`), or null for anything else. A notice tapped
 * with Work open names it so (`notification-open`), and with Work closed in `/?open=`.
 * @param {string} href
 * @param {Iterable<string>} pages  the host's pages that open so (`/today/`, `/calendar/`)
 * @param {string} [origin]
 */
export function hostPageOf(href, pages, origin = 'http://work.invalid') {
  let url;
  try { url = new URL(String(href ?? ''), `${origin}/`); } catch { return null; }
  if (url.origin !== new URL(origin).origin) return null;
  const page = [...pages].find((at) => typeof at === 'string' && at.endsWith('/')
    && (url.pathname === at || url.pathname === at.slice(0, -1) || url.pathname === `${at}index.html`));
  return page ? { page, src: page + url.search + url.hash } : null;
}

/**
 * What an address of the shell itself asks it to open (`/?open=/today/`: a notice tapped with Work
 * closed, the kit's links to the host's pages from Settings): that path; any other, as it is.
 * @param {string} href
 * @param {string} [origin]
 */
export function openedBy(href, origin = 'http://work.invalid') {
  let url;
  try { url = new URL(String(href ?? ''), `${origin}/`); } catch { return href; }
  if (url.origin !== new URL(origin).origin || !(url.pathname === '/' || url.pathname === '/w/')) return href;
  const inner = url.searchParams.get('open');
  return inner && inner.startsWith('/') && !inner.startsWith('//') ? inner : href;
}

/**
 * Where a link pressed inside a window goes, for a link that stays in it (`#/p/12` in Next, or
 * `#section` in an app whose routes are paths): its route there.
 */
export function linkRoute(href, current = '') {
  const now = String(current ?? '');
  if (!String(href).startsWith('#')) return String(href);
  if (!now || now.startsWith('#')) return String(href);
  return now.split('#')[0] + href;
}

/* --------------------------- the browser's address ---------------------------- */

// A route stays readable (`list/12`, `:` and `/` as they are), and nothing in it ends it: `#`
// would begin the page's own hash, `&` another parameter and `|` another window.
const encodeRoute = (route) => encodeURIComponent(String(route ?? '')).replace(/%2F/gi, '/').replace(/%3A/gi, ':');

/**
 * The windows in sight as the page's query: `?w=tasks:list/12|notes:%23/n/55`, and `&f=notes`
 * when the focus isn't on the first. No windows, no query.
 * @param {Array<{ module: string, route?: string }>} wins  in the layout's order
 * @param {string} [focus]
 */
export function encodeWindows(wins, focus = null) {
  const shown = wins.filter((w) => MOUNT.test(w.module));
  if (!shown.length) return '';
  const w = shown.map((win) => `${win.module}:${encodeRoute(win.route)}`).join('|');
  const f = focus && focus !== shown[0].module && shown.some((win) => win.module === focus) ? `&f=${focus}` : '';
  return `?w=${w}${f}`;
}

/**
 * The windows a query names (`location.search`), the modules of this host only, each once.
 * A `|` the address bar wrote as `%7C` still parts two windows.
 * @returns {{ wins: Array<{ module: string, route: string }>, focus: string|null }}
 */
export function decodeWindows(search, mounts) {
  const known = new Set(mounts);
  const raw = String(search ?? '').replace(/^\?/, '').split('&');
  const value = (name) => raw.find((p) => p.startsWith(`${name}=`))?.slice(name.length + 1) ?? null;
  const wins = [];
  for (const part of (value('w') || '').split(/\||%7C(?=[a-z][a-z0-9-]{1,30}:)/i)) {
    const at = part.indexOf(':');
    const module = at > 0 ? part.slice(0, at) : part;
    if (!known.has(module) || wins.some((w) => w.module === module)) continue;
    let route = '';
    try { route = decodeURIComponent(at > 0 ? part.slice(at + 1) : ''); } catch { route = ''; }
    wins.push({ module, route });
  }
  const f = value('f');
  return { wins, focus: wins.some((w) => w.module === f) ? f : wins[0]?.module ?? null };
}

/* --------------------------------- the layout --------------------------------- */

/** The modules a layout shows, column by column, top to bottom. */
export const visibleOf = (layout) => (layout?.cols || []).flatMap((col) => col.wins || []);

/**
 * The views the rail's panel offers, in its order: each a shape as windows.js
 * `columns()` takes it, the windows each column stacks. One window; two side by side, or one above
 * the other; three side by side, one big beside two stacked, or two stacked beside one big; four
 * side by side, or two by two. Through `columns()` the windows slide to it, with the shares its
 * bars had the last time it showed.
 */
export const VIEWS = Object.freeze([
  { id: '1', shape: [1] },
  { id: '2', shape: [1, 1] },
  { id: '2r', shape: [2] },
  { id: '3', shape: [1, 1, 1] },
  { id: '3l', shape: [1, 2] },
  { id: '3r', shape: [2, 1] },
  { id: '4', shape: [1, 1, 1, 1] },
  { id: '2x2', shape: [2, 2] },
].map((view) => Object.freeze({ ...view, windows: view.shape.reduce((sum, stack) => sum + stack, 0) })));

/**
 * The view a layout is, by its shape: one of VIEWS' ids, or null for one only dragging makes (four
 * windows in three columns, say). A desk with nothing is one window's.
 */
export function viewOf(layout) {
  const shape = (layout?.cols || []).map((col) => (col.wins || []).length).join('');
  if (!shape) return '1';
  return VIEWS.find((view) => view.shape.join('') === shape)?.id ?? null;
}

/**
 * The views on offer with `count` modules to show (a view needs a module for each window), and
 * whether each `fits` a desk that holds `columns` (windows.js fitColumns): one that doesn't would
 * be squeezed into another shape.
 */
export function viewsFor(count, columns = 4) {
  return VIEWS.filter((view) => view.windows <= Math.max(1, count)).map((view) => ({ ...view, fits: view.shape.length <= columns }));
}

/**
 * A layout with only the modules there are (`available`): one that went (turned off, or another
 * install's layout kept by this browser) leaves its slot, and an empty column goes. Null when
 * nothing of it is left.
 */
export function keepAvailable(layout, available) {
  const have = new Set(available);
  const cols = (layout?.cols || [])
    .map((col) => ({ ...col, wins: [...new Set((col.wins || []).filter((m) => have.has(m)))] }))
    .filter((col) => col.wins.length);
  const seen = new Set();
  for (const col of cols) col.wins = col.wins.filter((m) => !seen.has(m) && seen.add(m));
  const left = cols.filter((col) => col.wins.length);
  if (!left.length) return null;
  const shown = left.flatMap((col) => col.wins);
  return { ...layout, cols: left, focus: shown.includes(layout.focus) ? layout.focus : shown[0] };
}

/**
 * The layout that shows `modules` (the address's windows, in order) in the shape `layout` has:
 * as many windows as it holds, filled in order; with a different count, one column each (two
 * stacked from the fifth on would not fit: at most four).
 */
export function layoutWith(layout, modules, focus = null) {
  const wanted = [...new Set(modules)].slice(0, 4);
  const shape = (layout?.cols || []).map((col) => (col.wins || []).length);
  const holds = shape.reduce((a, b) => a + b, 0);
  let cols;
  if (holds === wanted.length && holds) {
    let i = 0;
    cols = layout.cols.map((col) => ({ ...col, wins: col.wins.map(() => wanted[i++]) }));
  } else {
    cols = wanted.map((module, i) => ({ w: layout?.cols?.[i]?.w || 1, wins: [module] }));
  }
  return { cols, focus: wanted.includes(focus) ? focus : wanted[0] ?? null };
}

/**
 * The layout to start with, from the device's (`kept`) and the address's windows (decodeWindows):
 * when every window the address names is in the device's layout, that layout with the focus where
 * the address says (a phone's address names the window in sight only, and reloading it there made
 * the one-window layout the device's for every width); otherwise the address's windows, in its
 * shape when they fit (layoutWith).
 */
export function startLayout(kept, fromAddress) {
  const named = fromAddress?.wins?.map((w) => w.module) || [];
  if (!named.length) return kept;
  const shown = visibleOf(kept);
  if (kept && named.every((module) => shown.includes(module))) return { ...kept, focus: fromAddress.focus ?? named[0] };
  return layoutWith(kept, named, fromAddress.focus);
}

/** The layout with `module` where `target` was, and the focus on it. */
export function replaceIn(layout, target, module) {
  return {
    ...layout,
    cols: layout.cols.map((col) => ({ ...col, wins: col.wins.map((m) => (m === target ? module : m)) })),
    focus: module,
  };
}

/**
 * The layout with window `target` showing `wanted` (the arrow on a window's head), and the focus
 * on it: if another window shows `wanted`, the two trade places, as when one is dragged onto the
 * other. Each thing is in one window at a time.
 */
export function showInstead(layout, target, wanted) {
  if (target === wanted) return layout;
  return {
    ...layout,
    cols: layout.cols.map((col) => ({
      ...col,
      wins: col.wins.map((m) => (m === target ? wanted : m === wanted ? target : m)),
    })),
    focus: wanted,
  };
}

/**
 * What the arrow on a window's head offers: every module, a line, and the host's pages, each with
 * whether that window shows it (`current`) or another one does (`elsewhere`).
 * @param {object} options
 * @param {string[]} options.modules  the modules in use, in the rail's order
 * @param {string[]} options.pages    the host's pages on offer, by the names a layout gives them
 * @param {object} options.layout     windows.js's
 * @param {string} options.showing    what the window shows now
 * @returns {Array<{ name: string, current: boolean, elsewhere: boolean }|'separator'>}
 */
export function pickerOptions({ modules = [], pages = [], layout, showing }) {
  const shown = visibleOf(layout);
  const option = (name) => ({ name, current: name === showing, elsewhere: name !== showing && shown.includes(name) });
  return [...modules.map(option), ...(modules.length && pages.length ? ['separator'] : []), ...pages.map(option)];
}

/**
 * Which window shows something opened in `module`:
 * - `here`: a window in sight already shows that module: it goes there, and takes the focus;
 * - `replace`: with several windows, the one used least recently, not the one it was opened
 *   from (`from`), shows it now (`target`);
 * - `switch`: with one window in sight (or a phone's one at a time), that module takes its
 *   place; the one before stays mounted, and Back brings it again.
 * @param {object} options
 * @param {string} options.module
 * @param {object} options.layout     windows.js's
 * @param {string} [options.from]     the module it was opened from
 * @param {Map<string, number>} [options.used]  when each window was last used (higher: later)
 * @param {boolean} [options.single]  one window at a time, whatever the layout says (a phone)
 * @returns {{ how: 'here'|'replace'|'switch', target?: string }}
 */
export function decideOpen({ module, layout, from = null, used = new Map(), single = false }) {
  const shown = visibleOf(layout);
  if (shown.includes(module) && !single) return { how: 'here' };
  if (single || shown.length < 2) return { how: 'switch' };
  const others = shown.filter((m) => m !== from);
  const pool = others.length ? others : shown;
  // The least recently used; one never used counts as the oldest, the first of them in the layout.
  const target = pool.reduce((best, m) => ((used.get(m) ?? -1) < (used.get(best) ?? -1) ? m : best), pool[0]);
  return { how: 'replace', target };
}

/** The module something is opened from: `from` may be a module, a ref or a URL of one. */
export function moduleOfFrom(from, mounts = []) {
  if (!from) return null;
  const text = String(from);
  if (MOUNT.test(text)) return text;
  return parseRef(text)?.module ?? placeOf(text, mounts)?.module ?? null;
}

/* ---------------------------------- modules ----------------------------------- */

/** The kind of thing a module creates first ("Create in Notes"): the first its cards create. */
export function creatableOf(listing) {
  return Object.entries(listing?.links || {}).find(([, kind]) => kind?.creates)?.[0] ?? null;
}

/* ------------------------------- starting offline ------------------------------ */

/**
 * Whether this person hasn't chosen their modules yet (GET /api/modules `chosen: false`, a new
 * account): the shell sends them to the home's first start (`/?modules`: the modules, the tour,
 * the AI agent), which comes back to the shell once they are chosen.
 */
export const firstRun = (answer) => answer?.chosen === false;

/**
 * What the shell keeps of a start with a signal, to start again without one (work.js `start`):
 * the person, only what the rail shows of them, and the modules they use as /api/modules said.
 * Each module keeps its own copy of what it showed; this is only what lets the shell put them on.
 */
export function startRecord(user, answer) {
  if (user?.id == null || !answer || !Array.isArray(answer.modules)) return null;
  const { id, username = null, display_name: displayName = null, email = null, role = null, theme = null } = user;
  return { user: { id, username, display_name: displayName, email, role, theme }, modules: answer };
}

/** A kept start, read back: → { user, modules } or null, if it isn't one (another version's, broken). */
export function readStartRecord(text) {
  try {
    const kept = JSON.parse(text || 'null');
    return kept?.user?.id != null && Array.isArray(kept.modules?.modules) ? kept : null;
  } catch {
    return null;
  }
}

/* ------------------------------ a module that fails ----------------------------- */

/** How long after the page reloaded for a module that couldn't open it won't reload for one again. */
export const RELOAD_GAP_MS = 60 * 1000;

/**
 * What a module that couldn't open in its window does next (work.js `failed`). A file of its code
 * that failed stays failed for the whole page, because the browser keeps the failure under that
 * file's address, and trying again in the page asks anew only for main.js. The first time, then:
 * - `reload` the page, when no other window has its module open (nobody is in the middle of
 *   anything), there is a signal (without one a reload may leave no page at all), and the page
 *   didn't reload for this less than RELOAD_GAP_MS ago (`reloadedAt`), so it never loops;
 * - `retry` in the page otherwise (a main.js that failed alone opens so).
 * After that, `show` the failure with its buttons.
 */
export function afterFailure({ tries, othersOpen = false, online = true, reloadedAt = null, now = Date.now() }) {
  if (tries > 1) return 'show';
  const since = Number.isFinite(reloadedAt) ? now - reloadedAt : Infinity;
  const justReloaded = since >= 0 && since < RELOAD_GAP_MS;
  return !othersOpen && online && !justReloaded ? 'reload' : 'retry';
}

/* --------------------------------- Croc's key --------------------------------- */

/** Croc's mount, and what the keyhole on the rail asks of it (work.js `askKey`): `{ waiting: n }`. */
export const CROC = 'croc';
export const KEYS_URL = '/croc/api/keys';
/** How often a page in sight asks again, and how long it waits for one answer. */
export const KEYS_EVERY_MS = 60 * 1000;
export const KEYS_PATIENCE_MS = 10 * 1000;

/** Whether a key waits: only an answer `{ waiting: n }` with n above 0 says so. */
export const keyWaiting = (answer) => Number.isFinite(answer?.waiting) && answer.waiting > 0;

/**
 * Asks Croc whether a key waits, with the page's `fetchFn`. → true only for a 200 that says so;
 * any other status, a failure, a body that isn't JSON or no answer in time is false, and nothing is
 * thrown or logged. Only for a person with Croc among their modules: without it this is never
 * called (Work's open-source copies have no Croc, and ask nothing).
 */
export async function askKeys(fetchFn, { patience = KEYS_PATIENCE_MS } = {}) {
  try {
    const res = await fetchFn(KEYS_URL, {
      credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' },
      ...(patience && globalThis.AbortSignal?.timeout ? { signal: AbortSignal.timeout(patience) } : {}),
    });
    return res.status === 200 && keyWaiting(await res.json());
  } catch {
    return false;
  }
}
