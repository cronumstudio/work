/**
 * Cronum Work's calendar, at /calendar/: by day, what has a date in every
 * module the person uses — Tasks' due dates, Projects' projects, phases, tasks
 * and milestones, Notes' daily notes. An item pressed opens its card over the
 * calendar (calendar-card.js), to change it there or open it in its module (its
 * `url`); with a key held, its link opens as links do.
 *
 * - What it shows is the host's (suite-core calendar.js): GET api/calendar
 *   with the days in sight, `{ modules, items, failed }`. Each range is asked
 *   once while nothing changes; the filters work on what came. A module's change
 *   (in Work's window, its shell's live channel; on its own, back in sight) asks
 *   again what it has, and an open card is told. Left open past midnight, today moves on to
 *   the new day the next time the page is in sight (page-fresh.js).
 * - The month goes on: week rows one after another in a panel that scrolls,
 *   more added (and their days asked for) as it nears either end. The month
 *   most in sight names the head, the arrows go from it, and the other months'
 *   days are dimmed. An item of several days is a bar across its days in each
 *   week row, one of a day a chip in its module's colour, and a day with more
 *   than fits says "+N", which opens that day's list. Projects and phases take
 *   the lanes the rest leave, so weeks of them don't hide a day's tasks. A week is seven
 *   columns, the bars on top and each day's items under its day. On a phone,
 *   a list by day of the same days (the agenda); its month goes on too, month
 *   after month, each month's name staying on top while its days pass. The week starts on Sunday in
 *   English and on Monday in the other languages (calendar-layout.js).
 * - The filters: a chip per module, "Only mine" and "Show done". The device
 *   remembers them and the view (`work.calendar.*`).
 * - Without a signal: each range made of those this device last loaded, with the kit's offline
 *   notice, and every range asked again by itself once the signal is back (page-copy.js). Nobody
 *   kept yet: a notice that it needs the signal, and the page anew once it is back.
 */
import { el, clear, append } from '../suite/dom.js';
import { t, currentLanguage, dateFormat, capitalize, listFormat } from '../suite/i18n.js';
import { api, SessionExpired, Offline } from '../suite/api.js';
import { icon } from '../suite/icons.js';
import { banner, blank, openDialog } from '../suite/ui.js';
import { registerWorker } from '../suite/worker.js';
import { workRegistry } from '../suite/mount.js';
import { openLocal } from '../suite/local.js';
import {
  VIEWS, timeOf, todayOf, addDays, firstDayOf, startOfWeek, monthOf, monthSpan, rangeOf, step, weeksFrom, monthMostIn, itemKey,
  visibleItems, itemsOn, isSpan, layWeek, agendaOf,
} from './calendar-layout.js';
import { itemCard } from './calendar-card.js';
import { COPIES, pageCopies, whenBack } from './page-copy.js';
import { stayFresh } from './page-fresh.js';
import { startPage } from './page-start.js';

const APP = { id: 'work', name: 'Cronum Work', icon: '../icons/favicon.svg?v=2' };
/** What the device remembers, each under `work.calendar.<name>`: view, hidden, mine, done. */
const KEY = 'work.calendar.';
/** A phone: the agenda in place of the grid. */
const PHONE = window.matchMedia('(max-width: 639px)');
/** The lanes a day of the month has room for; a day with more shows MONTH_LANES − 1 and "+N". */
const MONTH_LANES = 4;
/** What the month lays after the rest: what holds other items and takes weeks. */
const CONTAINER = (item) => item.type === 'project' || item.type === 'phase';
/** The continuous month: the weeks it opens with (from the week of the month before), those added at a time, and how near an end (in rows) adds them. */
const STRIP_WEEKS = 20;
const MORE_WEEKS = 8;
const EDGE = 3;
/** A phone's continuous month: the months it may add by itself while what it has is shorter than the screen (scrolling adds the rest). */
const AGENDA_MONTHS = 24;

const read = (name, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(KEY + name) ?? 'null');
    return value ?? fallback;
  } catch {
    return fallback;
  }
};
const keep = (name, value) => {
  try { localStorage.setItem(KEY + name, JSON.stringify(value)); } catch { /* private mode */ }
};

/** A day ('YYYY-MM-DD') written by Intl in the language in use. */
const written = (day, options) => dateFormat({ timeZone: 'UTC', ...options }).format(new Date(timeOf(day)));

/** From one day to another ("3–9 Nov 2026"), as the language writes a range. */
function writtenRange(from, to, options) {
  const format = dateFormat({ timeZone: 'UTC', ...options });
  const [a, b] = [new Date(timeOf(from)), new Date(timeOf(to))];
  return format.formatRange ? format.formatRange(a, b) : `${format.format(a)} – ${format.format(b)}`;
}

async function start() {
  // This device's language, who it is for (without a signal, the person kept here), then theirs.
  const copies = pageCopies(openLocal(COPIES.app, [COPIES.store]));
  const user = await startPage({ app: APP, copies, retry: 'calendar.retry' });
  if (!user) return;
  document.title = `${t('calendar.title')} · ${APP.name}`;
  // A thing opens in its window of Work's one-document shell, not on its module's page alone: the
  // shell's places.js writes its address.
  const shell = await import('../w/places.js');

  // The device's day, moved on past midnight (newDay): a window of the desk lives for days.
  let today = todayOf();
  const state = {
    view: VIEWS.includes(read('view')) ? read('view') : 'month',
    anchor: today,
    hidden: Array.isArray(read('hidden')) ? read('hidden') : [],
    mine: read('mine', false) === true,
    done: read('done', true) !== false,
    // The modules of the last answer, kept while the next range loads: the chips stay.
    modules: null,
    answer: null,
    loading: false,
    error: null,
    // Without a signal: what is drawn is made of the ranges kept here (page-copy.js).
    offline: false,
  };

  /* -------------------------------- the head -------------------------------- */

  const title = el('h1', { class: 'cal-title', 'aria-live': 'polite' });
  const status = el('span', { class: 'cal-status', role: 'status' });
  const prev = el('button', { type: 'button', class: 'kit-icon-btn', onClick: () => go(-1) }, icon('back'));
  const next = el('button', { type: 'button', class: 'kit-icon-btn', onClick: () => go(1) }, icon('chevron'));
  const todayButton = el('button', {
    type: 'button', class: 'kit-btn kit-btn--small cal-today', text: t('calendar.today'),
    onClick: () => {
      if (continuous()) scrollToMonth(monthOf(today));
      else { state.anchor = today; load(); }
    },
  });
  const views = el('div', { class: 'kit-segmented cal-views', role: 'group', 'aria-label': t('calendar.view.label') },
    VIEWS.map((view) => el('button', {
      type: 'button', 'data-value': view, text: t(`calendar.view.${view}`),
      onClick: () => {
        // From the month of today to the week: today's week, not the month's first.
        if (view === 'week' && state.view !== 'week' && state.anchor.slice(0, 7) === today.slice(0, 7)) state.anchor = today;
        state.view = view;
        keep('view', view);
        load();
      },
    })));
  const filters = el('div', { class: 'cal-filters', role: 'group', 'aria-label': t('calendar.filters') });
  const notices = el('div', { class: 'cal-notices' });
  const body = el('main', { class: 'cal-body' });

  const head = el('header', { class: 'cal-head' },
    el('div', { class: 'cal-head__row' },
      // Cronum Work's mark: back to Work (in the shell, its window closes; on its own, the host's start).
      el('a', { class: 'cal-home', href: '../', title: APP.name, 'aria-label': APP.name },
        el('img', { src: APP.icon, alt: '', width: 28, height: 28 })),
      title, status,
      el('div', { class: 'cal-nav' }, prev, todayButton, next),
      views),
    filters);

  // In Work's window (its shell's frame), whose head closes it: no mark of its own to go back.
  const root = el('div', { class: 'cal', 'data-framed': window.parent !== window ? '' : null }, head, notices, body);
  clear(document.body).append(root);

  /* --------------------------------- loading -------------------------------- */

  /** Each range once while nothing changes: going back to a month shows it at once. */
  const answers = new Map();
  let asked = 0;

  const range = () => rangeOf(state.view, state.anchor, firstDayOf(currentLanguage()));
  /** The continuous month: the month view, weeks on a computer and the agenda on a phone. */
  const continuous = () => state.view === 'month';

  /**
   * The days from `from` to `to`, each range asked once while nothing changes and each whole answer
   * kept on this device (page-copy.js). Without a signal, what was kept of those days, and all asked
   * again once the signal is back; nothing kept of them, the Offline error.
   */
  async function answerFor(from, to) {
    const key = `${from}/${to}`;
    if (!answers.has(key)) {
      const answer = api.get(`../api/calendar?from=${from}&to=${to}`);
      answer.then((got) => copies.keepRange(user.id, from, to, got), () => answers.delete(key));
      answers.set(key, answer);
    }
    try {
      const answer = await answers.get(key);
      state.offline = false;
      return answer;
    } catch (err) {
      if (!(err instanceof Offline)) throw err;
      state.offline = true;
      waitForSignal();
      const kept = await copies.range(user.id, from, to);
      if (!kept) throw err;
      return kept;
    }
  }

  let waiting = null;
  /** Without a signal: everything in sight asked again, fresh, once it seems back (page-copy.js whenBack). */
  function waitForSignal() {
    waiting ??= whenBack(() => {
      waiting = null;
      refresh();
    });
  }

  /** What is in sight, asked; `quiet`, what is drawn stays until the answer (after a change). */
  async function load({ quiet = false } = {}) {
    if (continuous()) {
      openStrip();
      return;
    }
    const { from, to } = range();
    const ticket = ++asked;
    const answering = answerFor(from, to);
    state.loading = true;
    state.error = null;
    if (!quiet) state.answer = null;
    paint();
    try {
      const answer = await answering;
      // An answer missing a module that failed is asked again next time.
      if (answer.failed?.length) answers.delete(`${from}/${to}`);
      if (ticket !== asked) return;
      state.answer = answer;
      state.modules = answer.modules || [];
      listen();
    } catch (err) {
      if (ticket !== asked) return;
      // Signed out elsewhere: the page again, which asks to sign in.
      if (err instanceof SessionExpired) {
        window.location.reload();
        return;
      }
      // Without a signal and nothing kept: state.offline says so.
      if (!(err instanceof Offline)) state.error = err;
    }
    state.loading = false;
    paint();
    toCard();
  }

  function go(by) {
    if (continuous()) {
      scrollToMonth(monthOf(strip.focus, by));
      return;
    }
    state.anchor = step(state.view, state.anchor, by);
    load();
  }

  /* -------------------------------- painting -------------------------------- */

  const moduleOf = (mount) => (state.modules || []).find((m) => m.mount === mount) || { mount, name: mount };
  const shown = () => visibleItems(state.answer?.items || [], state);

  function paint() {
    if (!continuous()) closeStrip();
    paintHead();
    paintFilters();
    paintNotices();
    if (continuous()) {
      paintStrip();
      return;
    }
    const { view } = state;
    const days = range();
    const { from, to } = days;
    const phone = PHONE.matches;
    const items = shown();
    clear(body);
    body.dataset.view = phone ? 'agenda' : view;
    if (state.modules && !state.modules.length) return;
    if (phone) body.append(agenda(items, from, to));
    else body.append(week(days.weeks[0], items));
  }

  /** The head: the month (in the continuous one, the most in sight: the anchor) or the week, the arrows, today, the view, loading. */
  function paintHead() {
    const { view } = state;
    const { from, to, first, last } = range();
    title.textContent = view === 'month'
      ? capitalize(written(first, { month: 'long', year: 'numeric' }))
      : writtenRange(from, to, { day: 'numeric', month: 'short', year: 'numeric' });
    prev.title = t(`calendar.prev.${view}`);
    prev.setAttribute('aria-label', prev.title);
    next.title = t(`calendar.next.${view}`);
    next.setAttribute('aria-label', next.title);
    // Today in sight: the button has nowhere to go.
    todayButton.disabled = view === 'week' ? today >= from && today <= to : today >= first && today <= last;
    for (const button of views.children) button.setAttribute('aria-pressed', String(button.dataset.value === view));
    append(clear(status), state.loading ? [
      el('span', { class: 'kit-spinner', 'aria-hidden': 'true' }),
      el('span', { class: 'kit-visually-hidden', text: t('calendar.loading') }),
    ] : null);
    root.setAttribute('aria-busy', String(state.loading));
  }

  function paintFilters() {
    clear(filters);
    for (const m of state.modules || []) {
      const on = !state.hidden.includes(m.mount);
      filters.append(el('button', {
        type: 'button', class: 'kit-chip kit-chip--large cal-filter', 'aria-pressed': String(on),
        style: m.color ? `--module: ${m.color}` : null,
        onClick: () => {
          state.hidden = on ? [...state.hidden, m.mount] : state.hidden.filter((x) => x !== m.mount);
          keep('hidden', state.hidden);
          paint();
        },
      }, el('span', { class: 'cal-filter__dot', 'aria-hidden': 'true' }), el('span', { text: m.name })));
    }
    if (!state.modules?.length) return;
    filters.append(
      el('span', { class: 'cal-filters__gap', 'aria-hidden': 'true' }),
      toggle('mine', t('calendar.mine')),
      toggle('done', t('calendar.done')));
  }

  function toggle(name, label) {
    return el('button', {
      type: 'button', class: 'kit-chip kit-chip--large cal-toggle', 'aria-pressed': String(state[name]),
      onClick: () => {
        state[name] = !state[name];
        keep(name, state[name]);
        paint();
      },
    }, icon('check'), el('span', { text: label }));
  }

  function paintNotices() {
    clear(notices);
    if (state.offline) {
      // What this device kept, or that it needs the signal: asked again by itself once it is back.
      notices.append(banner({
        kind: 'warn', iconName: 'wifi-off', text: state.answer ? t('kit.offline.banner', { n: 0 }) : t('kit.offline.server'),
        action: { label: t('calendar.retry'), primary: false, onClick: () => refresh() },
      }));
    } else if (state.error) {
      notices.append(banner({
        kind: 'danger', iconName: 'info', text: t('calendar.error'),
        action: { label: t('calendar.retry'), onClick: () => load() },
      }));
      return;
    }
    const answer = state.answer;
    if (!answer) return;
    if (!state.modules.length) {
      notices.append(blank({ iconName: 'calendar', title: t('calendar.noModules') }));
      return;
    }
    const failed = (answer.failed || []).map((mount) => moduleOf(mount).name);
    if (failed.length) {
      notices.append(banner({ kind: 'warn', iconName: 'info', text: t('calendar.failed', { names: listFormat({ type: 'conjunction' }).format(failed) }) }));
    }
    // The month needs no notice: moving through it shows which days and months have nothing.
    if (continuous()) return;
    // Nothing in sight with these filters: said once, the grid stays to move from.
    const { from, to } = range();
    if (!shown().some((item) => item.start <= to && item.end >= from)) {
      notices.append(el('div', { class: 'cal-empty' },
        icon('calendar'),
        el('span', {},
          el('strong', { text: t('calendar.empty.week') }),
          el('small', { text: t('calendar.emptyHint') }))));
    }
  }

  /* ------------------------------- the pieces ------------------------------- */

  /** Each item drawn, by its node: what its card needs. */
  const cards = new WeakMap();

  /**
   * An item, a link to it in its module: a chip (`chip`), a bar across days (`bar`), or a row
   * with where it is (`row`, the week's columns, the agenda and a day's list). Pressed, its card
   * (`openCard`); without a `url`, a button with no link.
   */
  function itemLink(item, kind, { seg = null, span = false } = {}) {
    const m = moduleOf(item.module);
    const place = item.url ? shell.placeOf(item.url, [item.module], window.location.origin) : null;
    const href = place ? `../${shell.encodeWindows([place])}` : item.url || null;
    const done = item.state === 'done';
    // A day ahead of a task that repeats (Tasks' `repeat`): not a task yet, marked as Tasks marks its rows.
    const repeat = item.module === 'tasks' && item.type === 'repeat';
    const mark = repeat ? el('span', { class: 'cal-item__repeat', 'aria-hidden': 'true', text: '🔁' }) : null;
    const where = [m.name, item.where].filter(Boolean).join(' · ');
    const when = isSpan(item) ? writtenRange(item.start, item.end, { day: 'numeric', month: 'short' }) : null;
    const node = el(href ? 'a' : 'button', {
      class: `cal-item cal-item--${kind}`, href, type: href ? null : 'button',
      title: [item.title, where, when, done ? t('calendar.isDone') : null, repeat ? t('calendar.isRepeat') : null].filter(Boolean).join('\n'),
      style: m.color ? `--module: ${m.color}` : null,
      'data-done': done ? '' : null,
      'data-repeat': repeat ? '' : null,
      'data-cut-start': seg && !seg.starts ? '' : null,
      'data-cut-end': seg && !seg.ends ? '' : null,
    },
    kind === 'chip' ? el('span', { class: 'cal-item__dot', 'aria-hidden': 'true' }) : null,
    kind === 'row'
      ? el('span', { class: 'cal-item__text' },
        el('span', { class: 'cal-item__title' }, mark, item.title),
        el('span', { class: 'cal-item__where', text: span && when ? `${when} · ${where}` : where }))
      : [
        mark,
        el('span', { class: 'cal-item__title', text: item.title }),
      ],
    done ? el('span', { class: 'kit-visually-hidden', text: ` (${t('calendar.isDone')})` }) : null,
    repeat ? el('span', { class: 'kit-visually-hidden', text: ` (${t('calendar.isRepeat')})` }) : null);
    cards.set(node, { item, href });
    return node;
  }

  /**
   * A press on an item opens its card, before Work's window follows its link (work.js
   * `watchCalendar` listens on the document on the way down: this, on the window, goes first).
   */
  window.addEventListener('click', (ev) => {
    const found = cards.get(ev.target.closest?.('.cal-item'));
    if (!found || ev.defaultPrevented || ev.button > 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault();
    openCard(found);
  }, true);

  /** The card open: its item's key and the card, told when what is in sight is asked again. */
  let open = null;

  function openCard({ item, href }) {
    const card = itemCard(item, {
      module: moduleOf(item.module),
      href,
      when: (it) => capitalize(isSpan(it)
        ? writtenRange(it.start, it.end, { day: 'numeric', month: 'long', year: 'numeric' })
        : written(it.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
      onChange: changed,
    });
    open = { key: itemKey(item), item, card };
  }

  /** The open card's item as the last answer has it, if it changed. */
  function toCard() {
    if (!open?.card.dialog.open) return;
    const fresh = state.answer?.items.find((x) => itemKey(x) === open.key);
    if (!fresh || fresh === open.item) return;
    // The strip keeps the card's item from now on, brought up to date.
    open.card.update(fresh);
    strip?.items.set(open.key, open.item);
    state.answer = { ...state.answer, items: state.answer.items.map((x) => (x === fresh ? open.item : x)) };
  }

  /**
   * An item changed from its card: drawn again as it is now behind the card, then what is in
   * sight asked again, quietly (a task's days move its phase and its project too).
   */
  function changed(item, { gone }) {
    answers.clear();
    // The card's item in place of any copy a newer answer brought; none when it left the calendar.
    const key = itemKey(item);
    if (gone) strip?.items.delete(key);
    else strip?.items.set(key, item);
    if (state.answer) {
      const items = state.answer.items.map((x) => (itemKey(x) === key ? item : x));
      state.answer = { ...state.answer, items: gone ? items.filter((x) => x !== item) : items };
    }
    if (continuous()) {
      paintNotices();
      paintStrip();
    } else paint();
    refresh();
  }

  /**
   * Past midnight, today is another day: the marks and the Today button follow at once (the grid
   * paints again as its answer comes). → whether it moved.
   */
  function newDay() {
    const now = todayOf();
    if (now === today) return false;
    today = now;
    if (continuous()) {
      paintHead();
      paintStrip();
    } else paint();
    return true;
  }

  /** What is in sight asked again, quietly: what is drawn stays until it comes, and what is gone leaves. */
  function refresh() {
    newDay();
    answers.clear();
    if (!continuous()) {
      load({ quiet: true });
      return;
    }
    const [from, to] = stripSpan() || [];
    // Half a year an ask at most, within the host's year.
    for (let a = from; a && a <= to; a = addDays(a, 183)) {
      const b = addDays(a, 182);
      ask(a, b < to ? b : to, { fresh: true });
    }
  }

  // A module's change asks again what is in sight, quietly; past midnight, with today moved (page-fresh.js).
  const fresh = stayFresh({ refresh, modules: () => state.modules, newDay: () => todayOf() !== today, registry: workRegistry });
  function listen() { fresh.listen(); }

  /** The weekdays' names over the columns, from a week of days. */
  const weekdays = (days, options = { weekday: 'short' }) => el('div', { class: 'cal-weekdays', 'aria-hidden': 'true' },
    days.map((day) => el('span', { text: written(day, options) })));

  /** A day's number, which opens its week (from the month); a month's first says its month. */
  function dayNumber(day, { link = true } = {}) {
    const label = written(day, { weekday: 'long', day: 'numeric', month: 'long' });
    const text = written(day, day.endsWith('-01') ? { day: 'numeric', month: 'short' } : { day: 'numeric' });
    return link
      ? el('button', {
        type: 'button', class: 'cal-day__number', text, 'aria-label': label,
        onClick: () => { state.view = 'week'; state.anchor = day; keep('view', 'week'); load(); },
      })
      : el('span', { class: 'cal-day__number', text });
  }

  /** A week row of the month: its days, the bars and chips in lanes over them, and "+N". */
  function weekRow(days, items) {
    const { segments, more } = layWeek(items, days, { max: MONTH_LANES, behind: CONTAINER });
    // The days' numbers, then the lanes: the days behind span them all, so each row has its height.
    const row = el('div', { class: 'cal-week', style: `grid-template-rows: var(--cal-head) repeat(${MONTH_LANES}, var(--cal-lane)) minmax(0, 1fr)` });
    days.forEach((day, c) => row.append(el('div', {
      class: 'cal-day', style: `grid-column: ${c + 1}`, 'data-day': day,
      'data-today': day === today ? '' : null,
      'data-out': outOfFocus(day) ? '' : null,
    }, dayNumber(day))));
    for (const seg of segments) {
      if (seg.hidden) continue;
      const node = itemLink(seg.item, isSpan(seg.item) ? 'bar' : 'chip', { seg });
      node.style.gridColumn = `${seg.col + 1} / span ${seg.span}`;
      node.style.gridRow = String(seg.lane + 2);
      row.append(node);
    }
    more.forEach((n, c) => {
      if (!n) return;
      row.append(el('button', {
        type: 'button', class: 'cal-more', text: t('calendar.more', { n }),
        'aria-label': t('calendar.moreLabel', { n, day: written(days[c], { weekday: 'long', day: 'numeric', month: 'long' }) }),
        style: `grid-column: ${c + 1}; grid-row: ${MONTH_LANES + 1}`,
        onClick: () => dayList(days[c], items),
      }));
    });
    return row;
  }

  /* --------------------------- the continuous month -------------------------- */

  /**
   * The month view: { phone, focus, items, failed, loaded, asking, panel, scroller } and, on a
   * computer, { weeks, rows, head, top, rowHeight }, on a phone { months, sections }: the month
   * most in sight (the anchor too), the items of every answer once, the modules any failed, the
   * months answered, the answers awaited, what it is in the page and the part that scrolls; the
   * weeks shown, their rows, the weekdays and where it is in rows (kept when the rows' height
   * changes); or the months shown and theirs.
   */
  let strip = null;
  const outOfFocus = (day) => Boolean(strip) && day.slice(0, 7) !== strip.focus.slice(0, 7);
  const rowHeight = () => (strip.rows.length > 1 ? strip.rows[1].offsetTop - strip.rows[0].offsetTop : 0);
  /** The rows' height follows the window's: the strip stays on the week it was on. */
  const resized = new ResizeObserver(() => {
    if (!strip) return;
    const height = rowHeight();
    if (!height || height === strip.rowHeight) return;
    strip.rowHeight = height;
    strip.scroller.scrollTop = strip.top * height;
  });

  /** The strip from the month before the anchor's, at the anchor's month. */
  function openStrip() {
    closeStrip();
    const focus = monthOf(state.anchor);
    const phone = PHONE.matches;
    strip = { phone, focus, items: new Map(), failed: new Set(), loaded: new Set(), asking: 0 };
    if (phone) {
      strip.scroller = el('div', { class: 'cal-agenda-scroll' });
      Object.assign(strip, { panel: strip.scroller, months: [], sections: [] });
    } else {
      strip.head = weekdays(weeksFrom(startOfWeek(focus, firstDayOf(currentLanguage())), 1)[0]);
      strip.scroller = el('div', { class: 'cal-weeks' }, strip.head);
      Object.assign(strip, { panel: el('div', { class: 'cal-month' }, strip.scroller), weeks: [], rows: [], top: 0, rowHeight: 0 });
    }
    state.anchor = focus;
    state.answer = null;
    state.error = null;
    state.loading = false;
    root.toggleAttribute('data-strip', true);
    clear(body);
    body.dataset.view = phone ? 'agenda' : 'month';
    body.append(strip.panel);
    paint();
    if (phone) addMonths([-1, 0, 1, 2].map((by) => monthOf(focus, by)), 1);
    else add(weeksFrom(startOfWeek(monthOf(focus, -1), firstDayOf(currentLanguage())), STRIP_WEEKS), 1);
    scrollToMonth(focus, { smooth: false });
    strip.scroller.addEventListener('scroll', onScroll, { passive: true });
    if (!phone) resized.observe(strip.scroller);
  }

  function closeStrip() {
    if (!strip) return;
    resized.disconnect();
    strip = null;
    root.removeAttribute('data-strip');
  }

  /** Weeks added at the end (`at` 1) or the start (−1), and their days asked for. */
  function add(weeks, at) {
    const items = shown();
    const rows = weeks.map((days) => weekRow(days, items));
    if (at > 0) {
      strip.weeks.push(...weeks);
      strip.rows.push(...rows);
      strip.scroller.append(...rows);
    } else {
      // What was first stays where it was on the screen.
      const was = strip.rows[0];
      const before = was.offsetTop;
      strip.weeks.unshift(...weeks);
      strip.rows.unshift(...rows);
      strip.head.after(...rows);
      strip.scroller.scrollTop += was.offsetTop - before;
    }
    ask(weeks[0][0], weeks.at(-1)[6]);
  }

  /** A phone's months added at the end (`at` 1) or the start (−1), and their days asked for. */
  function addMonths(months, at) {
    const items = shown();
    const sections = months.map((month) => monthSection(month, items));
    keepInPlace(() => {
      if (at > 0) {
        strip.months.push(...months);
        strip.sections.push(...sections);
        strip.scroller.append(...sections);
      } else {
        strip.months.unshift(...months);
        strip.sections.unshift(...sections);
        strip.scroller.prepend(...sections);
      }
    });
    ask(months[0], monthSpan(months.at(-1)).last);
  }

  /**
   * A phone's months changed (added, or painted again) leave in sight what was: the month at the
   * top and how far into it. (Safari keeps nothing in place by itself.)
   */
  function keepInPlace(change) {
    const { scroller } = strip;
    const at = sectionAtTop();
    const month = at?.dataset.month;
    const into = at ? scroller.scrollTop - at.offsetTop : 0;
    change();
    const now = month ? strip.sections[strip.months.indexOf(month)] : null;
    if (!now) return;
    const place = now.offsetTop + Math.min(into, Math.max(0, now.offsetHeight - 1));
    if (Math.abs(scroller.scrollTop - place) >= 1) scroller.scrollTop = place;
  }

  /** A phone's month at the top. (A scroll to a month may stop a fraction of a pixel short of it.) */
  const sectionAtTop = () => strip.sections.find((section) => section.offsetTop + section.offsetHeight > strip.scroller.scrollTop + 1);

  const addBefore = () => (strip.phone
    ? addMonths([monthOf(strip.months[0], -2), monthOf(strip.months[0], -1)], -1)
    : add(weeksFrom(addDays(strip.weeks[0][0], -7 * MORE_WEEKS), MORE_WEEKS), -1));
  const addAfter = () => (strip.phone
    ? addMonths([monthOf(strip.months.at(-1), 1), monthOf(strip.months.at(-1), 2)], 1)
    : add(weeksFrom(addDays(strip.weeks.at(-1)[0], 7), MORE_WEEKS), 1));

  /** A month at the top (on a computer, its first week), the weeks or months around it added first. */
  function scrollToMonth(month, { smooth = true } = {}) {
    const behavior = smooth ? 'smooth' : 'auto';
    if (strip.phone) {
      while (month > strip.months.at(-1) || strip.months.indexOf(month) > strip.months.length - 3) addAfter();
      while (strip.months.indexOf(month) < 1) addBefore();
      strip.scroller.scrollTo({ top: strip.sections[strip.months.indexOf(month)].offsetTop, behavior });
      if (!smooth) refocus();
      return;
    }
    const first = startOfWeek(month, firstDayOf(currentLanguage()));
    while (first <= strip.weeks[EDGE][0]) addBefore();
    const index = strip.weeks.findIndex((days) => days[0] === first);
    while (strip.weeks.length - index < 6 + EDGE + 1) addAfter();
    strip.rowHeight = rowHeight();
    strip.top = index;
    strip.scroller.scrollTo({ top: strip.rows[index].offsetTop - strip.head.offsetHeight, behavior });
    if (!smooth) refocus();
  }

  /** Near an end, more weeks or months; and the month most in sight. (The browser sends it once a frame at most.) */
  function onScroll() {
    if (!strip) return;
    const { scroller } = strip;
    if (strip.phone) {
      // A screen from the top, or two from the end (the room after the last month among them).
      if (scroller.scrollTop < scroller.clientHeight) addBefore();
      else if (nearEnd(2 * scroller.clientHeight)) addAfter();
      refocus();
      return;
    }
    const height = rowHeight();
    if (scroller.scrollTop < EDGE * height) addBefore();
    else if (nearEnd(EDGE * height)) addAfter();
    strip.rowHeight = height;
    strip.top = scroller.scrollTop / height;
    refocus();
  }

  /** The days the strip has, from its first to its last, or null before it has any. */
  function stripSpan() {
    if (strip?.phone && strip.months.length) return [strip.months[0], monthSpan(strip.months.at(-1)).last];
    if (strip && !strip.phone && strip.weeks.length) return [strip.weeks[0][0], strip.weeks.at(-1)[6]];
    return null;
  }

  const nearEnd = (by) => strip.scroller.scrollHeight - strip.scroller.scrollTop - strip.scroller.clientHeight < by;

  /**
   * The month most in sight (on a phone, the one at the top, whose name stays there): the head
   * names it, the arrows go from it, the others' days dimmed.
   */
  function refocus() {
    let focus;
    if (strip.phone) {
      focus = sectionAtTop()?.dataset.month;
    } else {
      const height = rowHeight();
      const first = Math.max(0, Math.round(strip.scroller.scrollTop / height));
      const count = Math.max(1, Math.round((strip.scroller.clientHeight - strip.head.offsetHeight) / height));
      focus = monthMostIn(strip.weeks.slice(first, first + count));
    }
    if (!focus || focus === strip.focus) return;
    strip.focus = focus;
    state.anchor = focus;
    for (const cell of strip.scroller.querySelectorAll('.cal-day')) cell.toggleAttribute('data-out', outOfFocus(cell.dataset.day));
    paintHead();
  }

  /** The rows or months again (those from `from` to `to`, or all), with what the filters leave. */
  function paintStrip(from = null, to = null) {
    if (!strip) return;
    strip.panel.hidden = Boolean(state.modules && !state.modules.length);
    const items = shown();
    if (strip.phone) {
      keepInPlace(() => strip.sections.forEach((section, i) => {
        const month = strip.months[i];
        if (from && (monthSpan(month).last < from || month > to)) return;
        strip.sections[i] = monthSection(month, items);
        section.replaceWith(strip.sections[i]);
      }));
      return;
    }
    strip.rows.forEach((row, i) => {
      const days = strip.weeks[i];
      if (from && (days[6] < from || days[0] > to)) return;
      strip.rows[i] = weekRow(days, items);
      row.replaceWith(strip.rows[i]);
    });
  }

  /** The days from `from` to `to`, each range once while nothing changes; its items join the strip's (`fresh`: and replace what they had). */
  async function ask(from, to, { fresh = false } = {}) {
    const mine = strip;
    const answering = answerFor(from, to);
    mine.asking += 1;
    state.loading = true;
    paintHead();
    try {
      const answer = await answering;
      if (answer.failed?.length) answers.delete(`${from}/${to}`);
      if (strip !== mine) return;
      // The rows to paint again: these days, and those of what goes on past them.
      let [a, b] = [from, to];
      // Asked again: what these days had that the answer hasn't is gone (but a failed module's stays).
      if (fresh) {
        const now = new Set((answer.items || []).map(itemKey));
        for (const [key, item] of mine.items) {
          if (item.start > to || item.end < from || now.has(key) || answer.failed?.includes(item.module)) continue;
          mine.items.delete(key);
          if (item.start < a) a = item.start;
          if (item.end > b) b = item.end;
        }
      }
      for (const item of answer.items || []) {
        mine.items.set(itemKey(item), item);
        if (item.start < a) a = item.start;
        if (item.end > b) b = item.end;
      }
      for (const mount of answer.failed || []) mine.failed.add(mount);
      for (let month = monthOf(from); month <= to; month = monthOf(month, 1)) mine.loaded.add(month);
      state.modules = answer.modules || [];
      state.answer = { modules: state.modules, items: [...mine.items.values()], failed: [...mine.failed] };
      listen();
      toCard();
      paintFilters();
      paintNotices();
      paintStrip(a, b);
    } catch (err) {
      if (strip !== mine) return;
      if (err instanceof SessionExpired) {
        window.location.reload();
        return;
      }
      // Without a signal and nothing kept: state.offline says so.
      if (!(err instanceof Offline)) state.error = err;
      paintNotices();
    } finally {
      if (strip === mine) {
        mine.asking -= 1;
        state.loading = mine.asking > 0;
        paintHead();
        // A phone's months shorter than the screen: more, up to a point, since there is nothing to scroll yet.
        if (mine.phone && mine.months.length < AGENDA_MONTHS && nearEnd(2 * mine.scroller.clientHeight)) addAfter();
      }
    }
  }

  /** The week: the days' heads, the bars of what takes several days, then each day's items. */
  function week(days, items) {
    const spans = items.filter(isSpan);
    const { segments, lanes } = layWeek(spans, days);
    // The heads, a row per lane of bars (none without), and the days' items under them.
    const rows = `auto ${lanes ? `repeat(${lanes}, var(--cal-lane)) ` : ''}minmax(0, 1fr)`;
    const grid = el('div', { class: 'cal-wk', style: `grid-template-rows: ${rows}` });
    days.forEach((day, c) => {
      grid.append(el('div', {
        class: 'cal-wk__day', style: `grid-column: ${c + 1}`, 'data-today': day === today ? '' : null, 'data-first': c === 0 ? '' : null,
      }));
      grid.append(el('div', { class: 'cal-wk__head', style: `grid-column: ${c + 1}` },
        el('span', { class: 'cal-wk__weekday', text: written(day, { weekday: 'short' }) }),
        dayNumber(day, { link: false })));
      grid.append(el('div', { class: 'cal-wk__items', style: `grid-column: ${c + 1}; grid-row: ${lanes + 2}` },
        items.filter((item) => !isSpan(item) && item.start === day).map((item) => itemLink(item, 'row'))));
    });
    for (const seg of segments) {
      const node = itemLink(seg.item, 'bar', { seg });
      node.style.gridColumn = `${seg.col + 1} / span ${seg.span}`;
      node.style.gridRow = String(seg.lane + 2);
      grid.append(node);
    }
    return el('div', { class: 'cal-week-view' }, grid);
  }

  /** A phone's list by day: the days that have something, today named so; `level`, their heading's. */
  function agenda(items, from, to, { level = 'h2' } = {}) {
    const days = agendaOf(items, from, to);
    return el('ol', { class: 'cal-agenda' }, days.map(({ day, items: list }) => el('li', {
      class: 'cal-agenda__day', 'data-today': day === today ? '' : null,
    },
    el(level, { class: 'cal-agenda__date' },
      day === today ? el('span', { class: 'cal-agenda__now', text: t('calendar.today') }) : null,
      el('span', { text: capitalize(written(day, { weekday: 'long', day: 'numeric', month: 'long' })) })),
    el('ul', { class: 'cal-list' }, list.map(({ item, span }) => el('li', {}, itemLink(item, 'row', { span })))))));
  }

  /** A month of a phone's agenda: its name, which stays on top while its days pass, then its days, or that they are on their way. */
  function monthSection(month, items) {
    const list = agenda(items, month, monthSpan(month).last, { level: 'h3' });
    return el('section', { class: 'cal-agenda__month', 'data-month': month },
      el('h2', { class: 'cal-agenda__month-title', text: capitalize(written(month, { month: 'long', year: 'numeric' })) }),
      list.childElementCount ? list
        : strip.loaded.has(month) ? null : el('p', { class: 'cal-agenda__none', text: t('calendar.loading') }));
  }

  /** Everything on a day, from its "+N": a list in a dialog. */
  function dayList(day, items) {
    openDialog({
      title: capitalize(written(day, { weekday: 'long', day: 'numeric', month: 'long' })),
      width: '420px',
      content: el('ul', { class: 'cal-list' }, itemsOn(items, day).map((item) => el('li', {}, itemLink(item, 'row', { span: true })))),
    });
  }

  PHONE.addEventListener('change', () => load());
  load();
}

// Cronum Work's one service worker, at / (suite-core host.js `worker`).
if ('serviceWorker' in navigator) window.addEventListener('load', () => { registerWorker(); });

start().catch((err) => {
  console.error(err);
  // With a way to try again, and by itself once the signal or the server is back (whenBack): in a
  // window of Work's shell the frame stayed on the error while the shell lived, the next opening
  // finding it there.
  const again = () => window.location.reload();
  clear(document.body).append(el('main', { class: 'work-home' }, blank({
    iconName: 'refresh', title: t('errors.generic'), action: { label: t('calendar.retry'), onClick: again },
  })));
  whenBack(again);
});
