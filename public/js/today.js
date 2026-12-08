/**
 * Cronum Work's day, at /today/: what there is to do today in every module the person uses, and
 * what they did today. The morning notice of the daily summary opens it on «For today», the
 * evening one on «Done today» (`?v=done`); Settings › Daily summary links both. In Work's shell it
 * is a window of its own over the desk (shell/work.js), as the calendar is.
 *
 * - What it shows is the host's (suite-core, `day: '/today/'`): GET api/day, `{ date, modules,
 *   overdue, today, done, failed }`, once for both views: switching between them asks nothing.
 *   A module's change (in Work's window, its shell's live channel; on its own, back in sight)
 *   asks again, quietly; put away in Work's window, once when it shows again. Left open past
 *   midnight, it asks for the new day when it is next in sight.
 * - «For today»: what is carried over (every open thing dated before today, however old), each
 *   saying how late it is, then today's, and what was planned for today (Tasks' My Day) marked
 *   so. «Done today»: a line that counts it («7 tasks, 2 steps in
 *   Next and 1 note»), then what was done, earliest first, at its time. Both grouped by module, in
 *   its colour and with its icon; each row opens its thing in its module (in Work, its window).
 * - In Work's app (its web view) this page loaded on its own goes to Work's shell with itself in
 *   a window (`/?open=/today/…`, today-layout.js appShellAddress), as a notice tapped there does.
 * - Without a signal: the day this device last loaded, with the kit's offline notice, and the day
 *   asked again by itself once the signal is back (page-copy.js). Nothing kept yet: a notice that
 *   it needs the signal, and the page anew once it is back.
 */
import { el, clear, append } from '../suite/dom.js';
import { t, currentLanguage, dateFormat, capitalize, listFormat } from '../suite/i18n.js';
import { api, SessionExpired, Offline } from '../suite/api.js';
import { icon } from '../suite/icons.js';
import { banner, blank } from '../suite/ui.js';
import { registerWorker } from '../suite/worker.js';
import { workRegistry } from '../suite/mount.js';
import { framedIn } from '../suite/base.js';
import { openLocal } from '../suite/local.js';
import { timeOf, todayOf } from './calendar-layout.js';
import { VIEWS, viewOf, searchOf, daysLate, lateness, lateTier, byModule, inDayOrder, doneCounts, emptyIn, appShellAddress } from './today-layout.js';
import { COPIES, pageCopies, whenBack } from './page-copy.js';
import { stayFresh } from './page-fresh.js';
import { startPage } from './page-start.js';

const APP = { id: 'work', name: 'Cronum Work', icon: '../icons/favicon.svg?v=2' };
const FRAMED = window.parent !== window;

/** A day ('YYYY-MM-DD') written by Intl in the language in use. */
const written = (day, options) => dateFormat({ timeZone: 'UTC', ...options }).format(new Date(timeOf(day)));

/** The person's zone (their account's, else this browser's), for the times of what was done. */
function zoneOf(user) {
  const zone = user?.prefs?.tz;
  if (typeof zone !== 'string' || !zone) return undefined;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone }).format(0);
    return zone;
  } catch {
    return undefined;
  }
}

async function start() {
  // A thing opens in its window of Work's one-document shell, not on its module's page alone: the
  // shell's places.js writes its address.
  const shell = await import('../w/places.js');
  // In Work's app, on its own (a notice tapped on the phone): Work's shell, with this page in a window.
  const toShell = appShellAddress({ href: window.location.href, userAgent: navigator.userAgent, framed: framedIn() });
  if (toShell) {
    window.location.replace(toShell);
    return;
  }
  // This device's language, who it is for (without a signal, the person kept here), then theirs.
  const copies = pageCopies(openLocal(COPIES.app, [COPIES.store]));
  const user = await startPage({ app: APP, copies, retry: 'today.retry' });
  if (!user) return;
  document.title = `${t('today.title')} · ${APP.name}`;
  const timeZone = zoneOf(user);

  const state = {
    view: viewOf(window.location.search),
    answer: null,
    loading: false,
    error: null,
    // Without a signal: what is drawn is what was drawn already, or the copy kept here (page-copy.js).
    offline: false,
    // The day of this device when it was last asked: past midnight, the page asks for the new one.
    askedOn: null,
  };

  /* -------------------------------- the head -------------------------------- */

  const status = el('span', { class: 'day-status', role: 'status' });
  const views = el('div', { class: 'kit-segmented day-views', role: 'group', 'aria-label': t('today.view.label') },
    VIEWS.map((view) => el('button', {
      type: 'button', 'data-value': view, text: t(`today.view.${view}`),
      onClick: () => setView(view),
    })));
  const mark = el('span', { class: 'day-hero__mark', 'aria-hidden': 'true' });
  const date = el('h1', { class: 'day-hero__date' });
  const summary = el('p', { class: 'day-hero__sum', 'aria-live': 'polite' });
  const notices = el('div', { class: 'day-notices' });
  const body = el('main', { class: 'day-body' });

  const head = el('header', { class: 'day-head' },
    el('div', { class: 'day-head__row' },
      // Cronum Work's mark: back to Work (in the shell, its window closes; on its own, the host's start).
      el('a', { class: 'day-home', href: '../', title: APP.name, 'aria-label': APP.name },
        el('img', { src: APP.icon, alt: '', width: 28, height: 28 })),
      views, status),
    el('div', { class: 'day-hero' }, mark, el('div', { class: 'day-hero__text' }, date, summary)));

  // In Work's window (its shell's frame), whose head closes it: no mark of its own to go back.
  const root = el('div', { class: 'day', 'data-framed': FRAMED ? '' : null }, el('div', { class: 'day-page' }, head, notices, body));
  clear(document.body).append(root);

  function setView(view) {
    if (!VIEWS.includes(view)) return;
    state.view = view;
    // The address says the view: reloaded, or opened again from it, it is the same.
    const url = `${window.location.pathname}${searchOf(view)}`;
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(null, '', url);
    paint();
  }

  /* --------------------------------- loading -------------------------------- */

  let asked = 0;

  /** The day asked; `quiet`, what is drawn stays until the answer (after a change). */
  async function load({ quiet = false } = {}) {
    const ticket = ++asked;
    state.loading = true;
    state.error = null;
    if (!quiet) state.answer = null;
    state.askedOn = todayOf();
    paint();
    try {
      const answer = await api.get('../api/day');
      if (ticket !== asked) return;
      state.answer = answer;
      state.offline = false;
      copies.keepDay(user.id, answer);
      listen();
    } catch (err) {
      if (ticket !== asked) return;
      // Signed out elsewhere: the page again, which asks to sign in.
      if (err instanceof SessionExpired) {
        window.location.reload();
        return;
      }
      if (err instanceof Offline) {
        state.offline = true;
        if (!state.answer) state.answer = (await copies.day(user.id))?.answer ?? null;
        if (ticket !== asked) return;
        listen();
        waitForSignal();
      } else {
        state.error = err;
      }
    }
    state.loading = false;
    paint();
  }

  let waiting = null;
  /** Without a signal: the day asked again, quietly, once it seems back (page-copy.js whenBack). */
  function waitForSignal() {
    waiting ??= whenBack(() => {
      waiting = null;
      load({ quiet: true });
    });
  }

  /* -------------------------------- painting -------------------------------- */

  const modules = () => state.answer?.modules || [];
  const moduleOf = (mount) => modules().find((m) => m.mount === mount) || { mount, name: mount };

  function paint() {
    const { view, answer } = state;
    root.dataset.view = view;
    root.setAttribute('aria-busy', String(state.loading));
    for (const button of views.children) button.setAttribute('aria-pressed', String(button.dataset.value === view));
    append(clear(status), state.loading ? [
      el('span', { class: 'kit-spinner', 'aria-hidden': 'true' }),
      el('span', { class: 'kit-visually-hidden', text: t('today.loading') }),
    ] : null);
    clear(mark).append(icon(view === 'done' ? 'moon' : 'sun'));
    const day = answer?.date || state.askedOn || todayOf();
    date.textContent = capitalize(written(day, { weekday: 'long', day: 'numeric', month: 'long' }));
    summary.textContent = answer ? summaryOf(view, answer) : '';
    paintNotices();
    clear(body);
    if (!answer) return;
    if (!modules().length) {
      body.append(blank({ iconName: 'sun', title: t('today.noModules') }));
      return;
    }
    if (emptyIn(view, answer)) {
      body.append(view === 'done'
        ? emptyState(t('today.empty.done.title'), t('today.empty.done.text'))
        : emptyState(t('today.empty.plan.title'), t('today.empty.plan.text')));
      return;
    }
    if (view === 'done') {
      // As the day went: the host answers the latest first.
      body.append(section('done', null, inDayOrder(answer.done), doneRow));
      return;
    }
    const overdue = answer.overdue || [];
    const today = answer.today || [];
    body.append(
      overdue.length
        ? section('overdue', t('today.section.overdue'), overdue, (item) => planRow(item, { late: true }))
        : none('overdue', t('today.none.overdue')),
      today.length
        ? section('today', t('today.section.today'), today, (item) => planRow(item, { late: false }))
        : none('today', t('today.none.today')));
  }

  /** The line under the date: how much there is, or what was done. */
  function summaryOf(view, answer) {
    if (view === 'done') {
      const counts = doneCounts(answer.done, answer.modules);
      if (!counts.length) return t('today.sum.none');
      return capitalize(listFormat({ type: 'conjunction' }).format(counts.map(({ kind, n, name }) => t(`today.count.${kind}`, { n, name }))));
    }
    const overdue = (answer.overdue || []).length;
    const today = (answer.today || []).length;
    if (!overdue && !today) return t('today.sum.clear');
    return [
      overdue ? t('today.sum.overdue', { n: overdue }) : null,
      t('today.sum.today', { n: today }),
    ].filter(Boolean).join(' · ');
  }

  function paintNotices() {
    clear(notices);
    if (state.offline) {
      notices.append(state.answer
        ? banner({
          kind: 'warn', iconName: 'wifi-off', text: t('kit.offline.banner', { n: 0 }),
          action: { label: t('today.retry'), primary: false, onClick: () => load({ quiet: true }) },
        })
        : blank({ iconName: 'wifi-off', title: t('kit.offline.title'), text: t('kit.offline.server') }));
      return;
    }
    if (state.error) {
      notices.append(banner({
        kind: 'danger', iconName: 'info', text: t('today.error'),
        action: { label: t('today.retry'), onClick: () => load() },
      }));
      return;
    }
    const failed = (state.answer?.failed || []).map((mount) => moduleOf(mount).name);
    if (failed.length) {
      notices.append(banner({ kind: 'warn', iconName: 'info', text: t('today.failed', { names: listFormat({ type: 'conjunction' }).format(failed) }) }));
    }
  }

  /** A day with nothing in a view: a friendly line over its horizon (today.css draws the sun on it). */
  function emptyState(title, text) {
    return el('div', { class: 'day-empty' },
      el('span', { class: 'day-empty__mark', 'aria-hidden': 'true' }),
      el('strong', { class: 'day-empty__title', text: title }),
      el('p', { class: 'day-empty__text', text }));
  }

  /** A section with nothing while the other has something: one line, so it reads as good news. */
  function none(kind, text) {
    return el('section', { class: 'day-section day-section--none', 'data-section': kind },
      el('p', { class: 'day-none' }, icon('check'), el('span', { text })));
  }

  /** A section (`title`, or none for the done list): its items in groups by module, each in its colour. */
  function section(kind, title, items, row) {
    return el('section', { class: 'day-section', 'data-section': kind },
      title ? el('h2', { class: 'day-section__title' },
        el('span', { text: title }),
        el('span', { class: 'day-section__count', text: String(items.length) })) : null,
      byModule(items, modules()).map(({ module, items: list }) => el('div', {
        class: 'day-group', style: module.color ? `--module: ${module.color}` : null,
      },
      el(title ? 'h3' : 'h2', { class: 'day-group__head' },
        module.icon ? el('img', { class: 'day-group__icon', src: module.icon, alt: '', width: 18, height: 18 }) : el('span', { class: 'day-group__dot', 'aria-hidden': 'true' }),
        el('span', { class: 'day-group__name', text: module.name }),
        el('span', { class: 'day-group__count', text: String(list.length) })),
      el('ul', { class: 'day-list' }, list.map((item) => el('li', {}, row(item)))))));
  }

  /**
   * Where an item opens: the shell's address for its window (`../?w=tasks:…`, which the shell's
   * window catches and opens there; this page on its own opens the shell with it).
   */
  function linkOf(item) {
    const place = item.url ? shell.placeOf(item.url, [item.module], window.location.origin) : null;
    return place ? `../${shell.encodeWindows([place])}` : item.url || null;
  }

  /** A link to an item in its module, or a row with no link when it has none. */
  function itemNode(item, kind, children, label) {
    const href = linkOf(item);
    const m = moduleOf(item.module);
    return el(href ? 'a' : 'span', {
      class: `day-item day-item--${kind}`, href,
      title: label.filter(Boolean).join('\n'),
      style: m.color ? `--module: ${m.color}` : null,
    }, children);
  }

  /** Something to do: its title and where; carried over, how late; planned for today, so. */
  function planRow(item, { late }) {
    const days = late ? daysLate(item.date, state.answer.date) : 0;
    const due = written(item.date, { day: 'numeric', month: 'long' });
    const tags = [
      days ? el('span', { class: 'day-late', 'data-late': lateTier(days) },
        el('span', { text: lateLabel(days) }),
        el('span', { class: 'kit-visually-hidden', text: ` (${t('today.late.title', { date: due })})` })) : null,
      item.planned ? el('span', { class: 'day-planned', title: t('today.planned.hint') }, icon('sun'), el('span', { text: t('today.planned.label') })) : null,
    ].filter(Boolean);
    return itemNode(item, 'plan', [
      el('span', { class: 'day-item__text' },
        el('span', { class: 'day-item__title' }, el('span', { text: item.title })),
        item.where ? el('span', { class: 'day-item__where', text: item.where }) : null),
      tags.length ? el('span', { class: 'day-item__tags' }, tags) : null,
    ], [item.title, [moduleOf(item.module).name, item.where].filter(Boolean).join(' · '), days ? t('today.late.title', { date: due }) : null]);
  }

  /** Something done: at its time, a tick in its module's colour (a pencil for what was written). */
  function doneRow(item) {
    const at = new Date(item.at);
    const time = Number.isNaN(at.getTime()) ? '' : dateFormat({ hour: 'numeric', minute: '2-digit', timeZone }).format(at);
    return itemNode(item, 'done', [
      el('span', { class: 'day-item__at', text: time }),
      el('span', { class: 'day-item__text' },
        el('span', { class: 'day-item__title', text: item.title }),
        item.where ? el('span', { class: 'day-item__where', text: item.where }) : null),
      el('span', { class: 'day-tick', 'aria-hidden': 'true' }, icon(item.kind === 'written' ? 'edit' : 'check')),
    ], [item.title, [moduleOf(item.module).name, item.where].filter(Boolean).join(' · '), time]);
  }

  let relative = null;
  /** "Yesterday", "3 days ago", "2 weeks ago": Intl's words in the language in use. */
  function lateLabel(days) {
    const { value, unit } = lateness(days);
    relative ??= new Intl.RelativeTimeFormat(currentLanguage(), { numeric: 'auto' });
    return capitalize(relative.format(-value, unit));
  }

  /* ------------------------------ staying fresh ----------------------------- */

  // A module's change asks the day again, quietly; past midnight, the new day (page-fresh.js).
  const fresh = stayFresh({
    refresh: () => load({ quiet: true }),
    modules,
    newDay: () => Boolean(state.askedOn) && state.askedOn !== todayOf(),
    registry: workRegistry,
  });
  function listen() { fresh.listen(); }
  // The shell opens it again (a notice tapped, Settings' link), maybe on the other view: shown so,
  // and asked again, since what the notice told may be newer than what it has.
  window.addEventListener('cw-open', (ev) => {
    const detail = ev.detail;
    if (!detail || typeof detail.url !== 'string') return;
    detail.handled = true;
    let search = '';
    try { search = new URL(detail.url, window.location.href).search; } catch { search = ''; }
    setView(viewOf(search));
    fresh.caughtUp();
    load({ quiet: true });
  });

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
    iconName: 'refresh', title: t('errors.generic'), action: { label: t('today.retry'), onClick: again },
  })));
  whenBack(again);
});
