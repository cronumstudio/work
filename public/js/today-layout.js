/**
 * The day's page (today.js) as plain data, without a page: which view an address opens, how late
 * something carried over is, the rows of each module in its order, what was done in the order of
 * the day, what the done list counts and where Work's app sends this page loaded on its own.
 * node's tests read it as the browser does, with the kit where the server serves it
 * (test/today.test.js, through suite-core's web-resolve.mjs).
 *
 * A day is 'YYYY-MM-DD', counted in UTC as the calendar's are (calendar-layout.js): a summer time
 * change never makes something a day later than it is.
 */
import { daysBetween } from './calendar-layout.js';
import { openAddress } from '../suite/native.js';

/** The two views: what there is to do today (`plan`), and what was done (`done`, `?v=done`). */
export const VIEWS = Object.freeze(['plan', 'done']);

/** The view an address opens: `?v=done` the done list, anything else today's. */
export function viewOf(search) {
  let v = null;
  try { v = new URLSearchParams(String(search ?? '')).get('v'); } catch { v = null; }
  return v === 'done' ? 'done' : 'plan';
}

/** The query that opens a view: none for today's, the page's own address. */
export const searchOf = (view) => (view === 'done' ? '?v=done' : '');

/** How many days late a day is on `today`: 0 for today or later. */
export function daysLate(date, today) {
  if (typeof date !== 'string' || typeof today !== 'string') return 0;
  const days = daysBetween(date, today);
  return Number.isFinite(days) && days > 0 ? days : 0;
}

/**
 * How late, as Intl.RelativeTimeFormat says it (`format(-value, unit)`: "yesterday", "3 days ago",
 * "2 weeks ago"): days up to a fortnight, then weeks up to two months, then months, then years.
 * → { value, unit }, value ≥ 1.
 */
export function lateness(days) {
  const n = Math.max(1, Math.round(Number(days) || 1));
  if (n < 14) return { value: n, unit: 'day' };
  if (n < 60) return { value: Math.round(n / 7), unit: 'week' };
  if (n < 365) return { value: Math.max(2, Math.round(n / 30.44)), unit: 'month' };
  return { value: Math.max(1, Math.floor(n / 365.25)), unit: 'year' };
}

/** How strongly its lateness shows: a day, some days, a week or more, a month or more. */
export function lateTier(days) {
  if (days >= 30) return 'month';
  if (days >= 7) return 'week';
  if (days >= 2) return 'days';
  return 'day';
}

/**
 * Items in groups by module, in the order the host lists its modules; within each, in the order
 * they came (the host sorted them). A module the list doesn't name comes after, as it came.
 * → [{ module: { mount, name, color, icon }, items }]
 */
export function byModule(items, modules = []) {
  const groups = new Map();
  for (const m of modules) groups.set(m.mount, { module: m, items: [] });
  for (const item of items || []) {
    const mount = item?.module;
    if (!groups.has(mount)) groups.set(mount, { module: { mount, name: mount }, items: [] });
    groups.get(mount).items.push(item);
  }
  return [...groups.values()].filter((group) => group.items.length);
}

/**
 * What was done in the order of the day: the earliest first, as the day went, so what was done at
 * half past midnight comes before what was done at eleven. The host answers the latest first (it
 * keeps each module's latest when there are too many); the same instant keeps the host's order,
 * which is the modules'. Anything without an instant goes last.
 */
export function inDayOrder(done = []) {
  const time = (item) => {
    const at = Date.parse(item?.at);
    return Number.isNaN(at) ? Infinity : at;
  };
  return [...(done || [])].sort((a, b) => {
    const [x, y] = [time(a), time(b)];
    return x === y ? 0 : x < y ? -1 : 1;
  });
}

/**
 * What the done list counts, for its line ("7 tasks, 2 steps in Next and 1 note"): how many of
 * each kind, in that order, the module of the steps named. → [{ kind, n, name? }] without the
 * kinds that have none.
 */
export function doneCounts(done = [], modules = []) {
  const counts = [];
  for (const kind of ['completed', 'logged', 'written']) {
    const of = (done || []).filter((item) => item?.kind === kind);
    if (!of.length) continue;
    const mounts = [...new Set(of.map((item) => item.module))];
    // Steps say where they were logged: Next, or each module that logs them, by its name.
    const name = kind === 'logged' ? mounts.map((mount) => modules.find((m) => m.mount === mount)?.name || mount).join(', ') : null;
    counts.push(name ? { kind, n: of.length, name } : { kind, n: of.length });
  }
  return counts;
}

/** Whether the answer has nothing to show in a view. */
export function emptyIn(view, answer) {
  if (!answer) return false;
  if (view === 'done') return !(answer.done || []).length;
  return !(answer.overdue || []).length && !(answer.today || []).length;
}

/** What Work's app adds to its web view's user agent (suite-core native.js). */
const APP_AGENT = /\bCronumWorkApp\//;

/**
 * Where this page loaded on its own goes in Work's app: Work's shell, which opens it in a window
 * of its own (`/?open=/today/…`, the kit's openAddress, without the hash), as a notice tapped there
 * opens it. Never in a frame (the shell's window) or outside the app. → that address, or null to stay.
 */
export function appShellAddress({ href, userAgent = '', framed = false }) {
  if (framed || !APP_AGENT.test(String(userAgent))) return null;
  let url;
  try { url = new URL(String(href)); } catch { return null; }
  return openAddress(url, { hash: false });
}
