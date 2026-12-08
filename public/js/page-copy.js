/**
 * What the calendar and the daily summary last loaded, kept on this device: without a signal they
 * show it, as every module shows its own copy (the kit's `kit.offline.banner`, "Offline. Showing
 * what was last loaded"), and ask again by themselves once the signal is back (whenBack). In a window of Work's
 * desk they stay open for hours, so a start without a signal must not leave them stuck on an error.
 *
 * - In IndexedDB as `work-pages-local` (suite-core local.js openLocal): signing out deletes it with
 *   every module's copy (suite-core signin.js clearDeviceCopies takes every `*-local`).
 * - Each answer is kept as whose it is, and keeping one for somebody else drops what was kept for
 *   whoever was here before: nobody sees another person's day.
 * - The person: what a start without a signal needs (their id, and the zone of their times).
 * - The day: GET api/day's last whole answer (one with a module missing is not kept).
 * - The calendar: each range's last whole answer (GET api/calendar), RANGES at most; a range asked
 *   without a signal is made of those that touch it (rangeFrom).
 */
import { itemKey } from './calendar-layout.js';

export const COPIES = { app: 'work-pages', store: 'copies' };
/** The calendar's ranges kept: past these, the oldest go. */
export const RANGES = 24;
/** While the browser thinks it has a signal but the server doesn't answer: how often it asks again. */
export const RETRY_MS = 30000;

/**
 * The calendar's answer for the days from `from` to `to`, out of the ranges kept that touch them
 * (`{ from, to, at, answer }`), or null without any. Newest first: an item comes from the newest
 * range that has it, and one that a newer range had all its days in sight without is gone since.
 */
export function rangeFrom(kept, from, to) {
  const touching = kept.filter((range) => range.from <= to && range.to >= from).sort((a, b) => b.at - a.at);
  if (!touching.length) return null;
  const items = new Map();
  touching.forEach((range, i) => {
    for (const item of range.answer?.items || []) {
      if (item.start > to || item.end < from) continue;
      const key = itemKey(item);
      if (items.has(key)) continue;
      const first = item.start > from ? item.start : from;
      const last = item.end < to ? item.end : to;
      if (touching.slice(0, i).some((newer) => newer.from <= first && newer.to >= last)) continue;
      items.set(key, item);
    }
  });
  return { modules: touching[0].answer?.modules || [], items: [...items.values()], failed: [], at: touching[0].at };
}

/**
 * The copies, on `local` (openLocal(COPIES.app, [COPIES.store]), or memoryLocal in a test). Nothing
 * here fails a page: a browser that keeps nothing (a private window, a full disk) just has no copy.
 */
export function pageCopies(local) {
  const { store } = COPIES;
  const quietly = async (work, fallback = null) => {
    try { return await work(); } catch { return fallback; }
  };
  const records = () => quietly(() => local.entries(store), []);
  const mine = async (owner, key) => {
    const record = await quietly(() => local.get(store, key));
    return record && record.owner === owner ? record : null;
  };
  /** Kept for `owner`; what was kept for anybody else, gone. */
  const keep = (owner, key, record) => quietly(async () => {
    for (const [other, value] of await local.entries(store)) if (value?.owner !== owner) await local.delete(store, other);
    await local.put(store, key, { ...record, owner, at: Date.now() });
  });

  return {
    /** The person last signed in on this device, or null. */
    person: async () => (await quietly(() => local.get(store, 'person')))?.person ?? null,
    keepPerson: (user) => (user?.id == null ? null : keep(user.id, 'person', {
      person: { id: user.id, prefs: { tz: user.prefs?.tz ?? null } },
    })),
    /** The day last loaded for `owner`: { answer, at }, or null. */
    day: (owner) => mine(owner, 'day'),
    keepDay: (owner, answer) => (answer?.failed?.length ? null : keep(owner, 'day', { answer })),
    /** The calendar's days from `from` to `to` as kept for `owner` (rangeFrom), or null. */
    async range(owner, from, to) {
      const kept = (await records()).map(([, value]) => value).filter((value) => value?.owner === owner && value.kind === 'range');
      return rangeFrom(kept, from, to);
    },
    async keepRange(owner, from, to, answer) {
      if (answer?.failed?.length) return;
      await keep(owner, `range:${from}/${to}`, { kind: 'range', from, to, answer });
      const ranges = (await records()).filter(([, value]) => value?.kind === 'range').sort(([, a], [, b]) => b.at - a.at);
      await quietly(async () => { for (const [key] of ranges.slice(RANGES)) await local.delete(store, key); });
    },
  };
}

/**
 * `again()` once, when the signal seems back: the browser says so, the page is shown again (in
 * Work's window `cw-shown`, on its own back in sight), or every RETRY_MS while the browser thinks
 * it has one and the server is what doesn't answer. Returns what stops waiting.
 */
export function whenBack(again, { win = window, doc = document, every = RETRY_MS } = {}) {
  let waiting = true;
  const back = () => {
    if (!waiting) return;
    stop();
    again();
  };
  const maybe = () => { if (win.navigator?.onLine !== false) back(); };
  const inSight = () => { if (doc.visibilityState === 'visible') maybe(); };
  const timer = setInterval(maybe, every);
  win.addEventListener('online', back);
  win.addEventListener('cw-shown', maybe);
  doc.addEventListener('visibilitychange', inSight);
  function stop() {
    waiting = false;
    clearInterval(timer);
    win.removeEventListener('online', back);
    win.removeEventListener('cw-shown', maybe);
    doc.removeEventListener('visibilitychange', inSight);
  }
  return stop;
}
