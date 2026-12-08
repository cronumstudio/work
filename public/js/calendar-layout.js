/**
 * The calendar's arithmetic (calendar.js), without a page: days as
 * 'YYYY-MM-DD', the days a month or a week shows, which items the filters
 * leave, where each item goes in a week row and how many don't fit in a day.
 *
 * A day is a date with no time and no zone: it is counted in UTC, so a summer
 * time change never makes a day 23 hours long.
 */
import { dayKey, addDays, daysBetween } from '../suite/days.js';

/** How many weeks a month shows: always six, so the page doesn't jump from month to month. */
export const MONTH_WEEKS = 6;

/** The views: a month in weeks, or one week. */
export const VIEWS = Object.freeze(['month', 'week']);

/** A day's first instant, in UTC milliseconds. */
export function timeOf(day) {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** The day of an instant in UTC milliseconds. */
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** `day` moved by `n` days, back when n is negative: the kit's, as every module moves one. */
export { addDays };

/** Days from `a` to `b`: 0 for the same day, negative when b comes first; the kit's. */
export { daysBetween };

/** The day of the week, 0 Sunday to 6 Saturday, as Date counts them. */
export const weekdayOf = (day) => new Date(timeOf(day)).getUTCDay();

/** Today on this device's clock, as the person sees it: the kit's day. */
export function todayOf(now = new Date()) {
  return dayKey(now);
}

/** The week's first day for a language: Sunday (0) in English, Monday (1) in the others. */
export function firstDayOf(lang) {
  return /^en\b/i.test(String(lang || '')) ? 0 : 1;
}

/** The first day of the week `day` is in. */
export function startOfWeek(day, firstDay = 1) {
  return addDays(day, -((weekdayOf(day) - firstDay + 7) % 7));
}

/** The first of `day`'s month, moved by `by` months. */
export function monthOf(day, by = 0) {
  const [y, m] = day.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + by, 1));
  return dayOf(first.getTime());
}

/** The days of `day`'s month: its first and its last. */
export function monthSpan(day) {
  const first = monthOf(day);
  return { first, last: addDays(monthOf(day, 1), -1) };
}

/**
 * The days a view shows around `anchor`: a month as six weeks from the week of its first day,
 * or the week `anchor` is in. → { from, to, weeks: [[day × 7], …], first, last } where first and
 * last are the month's (for a week, its own first and last day).
 */
export function rangeOf(view, anchor, firstDay = 1) {
  const week = view === 'week';
  const from = startOfWeek(week ? anchor : monthOf(anchor), firstDay);
  const count = week ? 1 : MONTH_WEEKS;
  const weeks = [];
  for (let w = 0; w < count; w += 1) {
    weeks.push(Array.from({ length: 7 }, (_, d) => addDays(from, w * 7 + d)));
  }
  const to = weeks.at(-1)[6];
  const { first, last } = week ? { first: from, last: to } : monthSpan(anchor);
  return { from, to, weeks, first, last };
}

/** `count` weeks one after another from `from` (a week's first day): [[day × 7], …]. */
export function weeksFrom(from, count) {
  return Array.from({ length: count }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(from, w * 7 + d)));
}

/**
 * The month most of `weeks` is in, as its first day: the one with the most of their days, the
 * earlier of two with as many. The continuous month names this one, its days not dimmed.
 */
export function monthMostIn(weeks) {
  const counts = new Map();
  for (const day of weeks.flat()) {
    const month = `${day.slice(0, 7)}-01`;
    counts.set(month, (counts.get(month) || 0) + 1);
  }
  let best = null;
  for (const [month, n] of counts) if (!best || n > counts.get(best) || (n === counts.get(best) && month < best)) best = month;
  return best;
}

/** What tells an item from another, in answers of ranges that overlap: its module, type and id. */
export const itemKey = (item) => `${item.module}/${item.type}/${item.id}`;

/** Where prev (-1) and next (+1) go from `anchor`: a month on, or a week on. */
export function step(view, anchor, by) {
  return view === 'week' ? addDays(anchor, 7 * by) : monthOf(anchor, by);
}

/**
 * What the filters leave: none of a module the person hid, only theirs with `mine` (an item that
 * says nothing about it, a daily note, is theirs), and the done ones only with `done`.
 */
export function visibleItems(items, { hidden = [], mine = false, done = true } = {}) {
  const off = new Set(hidden);
  return items.filter((item) => !off.has(item.module)
    && (!mine || item.mine !== false)
    && (done || item.state !== 'done'));
}

/** Whether an item takes more than one day. */
export const isSpan = (item) => item.end > item.start;

/** The items on `day`, whether they start there or run through it. */
export const itemsOn = (items, day) => items.filter((item) => item.start <= day && item.end >= day);

/**
 * Where each item goes in a week row of `days`: a segment from its first day in the row to its
 * last, in the first lane free on all of them (earliest first, the longest of a day first, then
 * in the order given). What `behind` says yes to is laid after all the rest, in the lanes they
 * leave: the month puts projects and phases there, so that weeks of them don't push a day's
 * tasks into "+N". With `max` lanes of room, a day with more than fit shows max − 1 and
 * "+N" in the last: a segment in the last lane is hidden where any of its days has more, and
 * so on until nothing changes.
 *
 * → { segments: [{ item, lane, col, span, starts, ends, hidden }], more: [n × days], lanes }
 *   `starts` / `ends`: the item begins / finishes in this row (not cut by its edge);
 *   `lanes`: the rows a day needs for what shows, "+N" included.
 */
export function layWeek(items, days, { max = Infinity, behind = () => false } = {}) {
  const first = days[0];
  const last = days.at(-1);
  const segments = items
    .filter((item) => item.start <= last && item.end >= first)
    .map((item, order) => {
      const start = item.start < first ? first : item.start;
      const end = item.end > last ? last : item.end;
      return {
        item, order, rank: behind(item) ? 1 : 0, lane: 0, col: daysBetween(first, start), span: daysBetween(start, end) + 1,
        starts: item.start >= first, ends: item.end <= last, hidden: false,
      };
    })
    .sort((a, b) => a.rank - b.rank || a.col - b.col || b.span - a.span || a.order - b.order);

  // Each lane: the columns taken in it so far.
  const taken = [];
  for (const seg of segments) {
    const cols = Array.from({ length: seg.span }, (_, i) => seg.col + i);
    let lane = taken.findIndex((used) => cols.every((c) => !used.has(c)));
    if (lane < 0) lane = taken.push(new Set()) - 1;
    for (const c of cols) taken[lane].add(c);
    seg.lane = lane;
  }

  const covers = (seg, c) => c >= seg.col && c < seg.col + seg.span;
  const countMore = () => days.map((_, c) => segments.filter((seg) => seg.hidden && covers(seg, c)).length);
  for (const seg of segments) if (seg.lane >= max) seg.hidden = true;
  let more = countMore();
  for (let changed = Number.isFinite(max); changed;) {
    changed = false;
    for (const seg of segments) {
      if (seg.hidden || seg.lane !== max - 1) continue;
      for (let c = seg.col; c < seg.col + seg.span; c += 1) {
        if (more[c] > 0) { seg.hidden = true; changed = true; break; }
      }
    }
    if (changed) more = countMore();
  }

  const shown = segments.filter((seg) => !seg.hidden);
  const lanes = Math.max(0, ...shown.map((seg) => seg.lane + 1), ...more.map((n) => (n ? max : 0)));
  for (const seg of segments) { delete seg.order; delete seg.rank; }
  return { segments, more, lanes };
}

/**
 * The agenda of a phone: the days from `from` to `to` that have something, each with its items.
 * An item of several days is listed once, on its first day in the range (`span` says it goes on);
 * the rest on their day, in the order given.
 * → [{ day, items: [{ item, span }] }]
 */
export function agendaOf(items, from, to) {
  const days = new Map();
  for (const item of items) {
    if (item.end < from || item.start > to) continue;
    const day = item.start < from ? from : item.start;
    if (!days.has(day)) days.set(day, []);
    days.get(day).push({ item, span: isSpan(item) });
  }
  return [...days.keys()].sort().map((day) => ({ day, items: days.get(day) }));
}
