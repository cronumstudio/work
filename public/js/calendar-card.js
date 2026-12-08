/**
 * An item of the calendar, pressed: a card over the calendar (as Next's step card) that shows it
 * and lets what it sensibly has be changed there, each with its module's own API, and under it
 * "Open in <module>", the link that pressing used to follow.
 *
 * - A task of Tasks: done, its title, its due day and its notes (PATCH /tasks/api/tasks/:id).
 * - A project of Projects: done, its name and its own start and end (PATCH /projects/api/projects/:id);
 *   a task or a milestone of one: done, its title and its days (PATCH /projects/api/tasks/:id); a
 *   phase: its title, its days being its parts'.
 * - A daily note of Notes: its text (PATCH /notes/api/notes/:id, from the version read).
 * - A day ahead of a task that repeats (Tasks' `repeat` items, `<task>-<day>`): its title, day and
 *   notes, and Delete, each asking first "only this one" or "this and the following", as a phone's
 *   calendar does (POST /tasks/api/tasks/:id/repeat-day, Tasks 1.154.0). A task that repeats asks
 *   the same when its day is moved or it is deleted from its card.
 *
 * Done is saved as it is ticked, and celebrated as in the modules (suite-core celebrate.js, the
 * person's one choice in Settings › Language and theme); the rest with Save. Whatever was saved
 * is the item's at once (`onChange(item, { gone })`), for the calendar to draw it again behind the
 * card; changed elsewhere meanwhile (`card.update`), it shows so where nothing was typed over. The kit's
 * dialog is the card: a sheet from the bottom on a phone, closed by Escape, a tap outside or its
 * ×. In Work's window its link is followed as the items' were (work.js `watchCalendar`).
 */
import { el } from '../suite/dom.js';
import { t } from '../suite/i18n.js';
import { api, errorMessage } from '../suite/api.js';
import { icon } from '../suite/icons.js';
import { formDialog, field, openDialog, QUESTION_WIDTH } from '../suite/ui.js';
import { celebrate } from '../suite/celebrate.js';

/** Projects' roles as its server counts them (store.js PERMISSIONS): a task needs 2, the project 3. */
const PROJECT_ROLES = { owner: 3, manager: 3, member: 2, viewer: 1 };

/** A task, milestone or phase of Projects: written by its id; its project read for the role of whoever asks. */
const projectsTask = {
  path: (item) => `../${item.module}/api/tasks/${item.id}`,
  readPath: (item) => {
    const project = new URLSearchParams(String(item.url || '').split('?')[1] || '').get('project');
    return project ? `../${item.module}/api/projects/${project}` : null;
  },
  read: (project) => ({ looking: (PROJECT_ROLES[project.my_role] || 0) < 2 }),
  // Days written by hand rule from then on, as when they are typed in the task's panel.
  write: (c, item) => ({
    ...('done' in c ? { status: c.done ? 'done' : 'todo' } : {}),
    ...('title' in c ? { title: c.title } : {}),
    ...('start' in c || 'end' in c ? { anchor: 'dates', start_date: c.start || null, end_date: c.end || null } : {}),
  }),
};

/** A task of Tasks read: its notes, its rule, and whether whoever asks may only look (a list shared as view). */
const tasksRead = (task) => ({ notes: task.notes || '', repeat: task.repeat || null, looking: task.permission === 'view' });

/**
 * What each kind of item has, by its module and type: `done` a box to tick, `title` editable,
 * `dates` 'due' or 'day' (one), 'span' (two) or 'fixed' (only written), `notes` a text read from
 * the module ('notes' or 'body'), and how it is read and written.
 */
const KINDS = {
  'tasks:task': {
    done: true, title: true, dates: 'due', notes: 'notes',
    path: (item) => `../${item.module}/api/tasks/${item.id}`,
    // Its rule too: one that repeats asks before its day moves or it is deleted. A list shared to
    // look at only (GET /api/tasks/:id says `permission`; a Tasks that doesn't, editable as before):
    // the card shows it, nothing is written.
    read: tasksRead,
    write: (c) => ({
      ...('done' in c ? { done: c.done } : {}),
      ...('title' in c ? { title: c.title } : {}),
      ...('start' in c ? { due_date: c.start || null } : {}),
      ...('notes' in c ? { notes: c.notes || null } : {}),
    }),
  },
  // A day ahead of a task that repeats: its task read (the notes are the series'), each change one
  // of that day of the series (seriesDay), never a PATCH of the task.
  'tasks:repeat': {
    done: false, title: true, dates: 'due', notes: 'notes', series: true,
    path: (item) => `../${item.module}/api/tasks/${seriesTaskOf(item)}`,
    read: tasksRead,
  },
  'projects:project': {
    done: true, title: true, dates: 'span',
    path: (item) => `../${item.module}/api/projects/${item.id}`,
    // Its own days: on the calendar it also takes its tasks'.
    read: (project) => ({ looking: (PROJECT_ROLES[project.my_role] || 0) < 3, start: project.start_date || '', end: project.end_date || '' }),
    write: (c) => ({
      ...('done' in c ? { status: c.done ? 'done' : 'active' } : {}),
      ...('title' in c ? { name: c.title } : {}),
      ...('start' in c || 'end' in c ? { start_date: c.start || null, end_date: c.end || null } : {}),
    }),
  },
  'projects:task': { ...projectsTask, done: true, title: true, dates: 'span' },
  'projects:milestone': { ...projectsTask, done: true, title: true, dates: 'day' },
  'projects:phase': { ...projectsTask, done: false, title: true, dates: 'fixed' },
  'notes:daily': {
    done: false, title: false, dates: 'fixed', notes: 'body',
    path: (item) => `../${item.module}/api/notes/${item.id}`,
    read: (note) => ({ notes: note.body || '', version: note.version, looking: note.role === 'view' }),
    write: (c, item, read) => ({ body: c.notes, version: read.version }),
  },
};

/** A day ahead of a repeating task is `<task>-<day>`: its task's id, and the day it stands for. */
const seriesTaskOf = (item) => String(item.id).split('-')[0];
const seriesDayOf = (item) => (item.type === 'repeat' ? String(item.id).slice(String(item.id).indexOf('-') + 1) : item.start);

/**
 * A task that repeats, changed or deleted on one of its days: only this one, or this and the
 * following, as a phone's calendar asks it. `key` says what is about to happen. Resolves
 * 'this', 'following' or null (left without choosing: nothing happens).
 */
function askScope(key) {
  return new Promise((resolve) => {
    let answer = null;
    openDialog({
      title: t('calendar.card.repeat.which'),
      width: QUESTION_WIDTH,
      content: [el('p', { text: t(`calendar.card.repeat.${key}`) })],
      actions: [
        { label: t('kit.cancel') },
        { label: t('calendar.card.repeat.following'), onClick: () => { answer = 'following'; } },
        { label: t('calendar.card.repeat.this'), primary: true, onClick: () => { answer = 'this'; } },
      ],
      onClose: () => resolve(answer),
    });
  });
}

/** The calendar's words for what the modules refuse, else the kit's. */
function errorText(err) {
  if (err?.code === 'field_required') return t('calendar.card.error.title');
  if (err?.code === 'end_before_start' || err?.code === 'note_conflict') return t(`calendar.card.error.${err.code}`);
  return errorMessage(err);
}

/**
 * The card of `item`: `module` its module ({ name, color }), `href` the link that opens it there
 * (null: none), `when(item)` its days written out, `onChange(item, { gone })` after each save;
 * `card.update(item)` the item as it is now, from elsewhere.
 */
export function itemCard(item, { module, href, when, onChange = () => {} }) {
  const kind = KINDS[`${item.module}:${item.type}`] || { dates: 'fixed' };
  const name = module.name || item.module;
  let read = {};
  let card = null;

  /* ---------------------------------- fields ---------------------------------- */

  const check = kind.done ? el('button', {
    type: 'button', class: 'cal-card__check', 'aria-pressed': String(item.state === 'done'),
    'aria-label': t('calendar.card.done'), title: t('calendar.card.done'),
    onClick: () => toggleDone(),
  }, icon('check')) : null;
  // A textarea, so a long title wraps; one line all the same: Enter saves.
  const title = kind.title
    ? el('textarea', {
      class: 'cal-card__title', name: 'title', rows: '1', maxlength: '300', 'aria-label': t('calendar.card.title'),
      value: item.title,
      onKeydown: (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); card.submit(); } },
      onInput: () => fit(title),
    })
    : el('h2', { class: 'cal-card__title', text: item.title });

  const dateInput = (value, label) => el('input', { type: 'date', class: 'kit-input', value, 'aria-label': label });
  let start = null;
  let end = null;
  let dates;
  if (kind.dates === 'due' || kind.dates === 'day') {
    start = dateInput(item.start, t(`calendar.card.${kind.dates}`));
    dates = field(t(`calendar.card.${kind.dates}`), start);
  } else if (kind.dates === 'span') {
    start = dateInput(item.start, t('calendar.card.start'));
    end = dateInput(item.end, t('calendar.card.end'));
    dates = el('div', { class: 'cal-card__span' }, field(t('calendar.card.start'), start), field(t('calendar.card.end'), end));
  } else {
    dates = el('p', { class: 'cal-card__when' }, icon('calendar'),
      el('span', {}, el('span', { text: when(item) }),
        item.type === 'phase' ? el('small', { text: t('calendar.card.phaseDays') }) : null));
  }
  // A day ahead of a task that repeats: not a task yet, which its card says under its day.
  const seriesHint = kind.series ? el('p', { class: 'kit-hint', text: t('calendar.card.repeatDays') }) : null;
  const notes = kind.notes ? el('textarea', {
    class: 'kit-input cal-card__notes', name: 'notes', rows: kind.notes === 'body' ? '9' : '3', disabled: true,
    placeholder: t('calendar.loading'),
  }) : null;

  const header = el('div', { class: 'cal-card__where' },
    el('span', { class: 'cal-card__dot', 'aria-hidden': 'true' }),
    el('span', { class: 'cal-card__names', text: [name, item.where].filter(Boolean).join(' · ') }),
    el('span', { class: 'cal-card__kind', text: t(`calendar.card.kind.${item.module}.${item.type}`) }));

  /* ---------------------------------- saving ---------------------------------- */

  /** What the fields say now that the item (or what was read of it) didn't. */
  function changes() {
    const c = {};
    if (kind.title && title.value.trim() !== item.title) c.title = title.value.trim();
    // The days go together: Projects checks the pair.
    if ((start && start.value !== (read.start ?? item.start)) || (end && end.value !== (read.end ?? item.end))) {
      c.start = start.value;
      if (end) c.end = end.value;
    }
    if (notes && 'notes' in read && notes.value !== read.notes) c.notes = notes.value;
    return c;
  }

  /** Whether the item is a day of a task that repeats, still to do: what changes it asks first. */
  const inSeries = () => item.module === 'tasks' && item.state !== 'done' && (kind.series || Boolean(read.repeat));
  /** Where a day of its series is acted on (Tasks' repeat-day). */
  const seriesPath = () => `../${item.module}/api/tasks/${kind.series ? seriesTaskOf(item) : item.id}/repeat-day`;

  /**
   * `c` written on that day of the series, after asking only this one or this and the following:
   * the day leaves the calendar as it was (a task on its own, or a new series from there), and
   * what is in sight is asked again. False when left without choosing: the card stays.
   */
  async function seriesDay(c) {
    const scope = await askScope('whichSave');
    if (!scope) return false;
    const changes = {};
    if ('title' in c) changes.title = c.title;
    if ('notes' in c) changes.notes = c.notes || null;
    if (c.start) changes.due_date = c.start;
    await api.post(seriesPath(), { day: seriesDayOf(item), scope, action: 'change', changes });
    onChange(item, { gone: true });
    return undefined;
  }

  /** Delete, of a day of a series: only this one (skipped), or this and the following (the series ends). */
  async function deleteDay() {
    const scope = await askScope('whichDelete');
    if (!scope) return;
    card.showError(null);
    try {
      await api.post(seriesPath(), { day: seriesDayOf(item), action: scope === 'this' ? 'skip' : 'stop' });
      onChange(item, { gone: true });
      card.close();
    } catch (err) {
      card.showError(err);
    }
  }

  /**
   * `c` written by the module, then the item's: its title, days and state as the card left them.
   * A day ahead of a series goes by seriesDay; a task that repeats asks before its day moves (only
   * this one keeps the rule's day). False when the question was left: the card stays.
   */
  async function save(c) {
    if ('title' in c && !c.title) throw { code: 'field_required' };
    if (c.start && c.end && c.end < c.start) throw { code: 'end_before_start' };
    if (kind.series) return seriesDay(c);
    // A milestone is one day: its end is its start.
    if (item.type === 'milestone' && 'start' in c) c.end = c.start;
    let body = kind.write(c, item, read);
    if (c.start && inSeries()) {
      const scope = await askScope('whichDate');
      if (!scope) return false;
      if (scope === 'this') body = { ...body, repeat_scope: 'this' };
    }
    const answer = await api.patch(kind.path(item), body);
    if ('title' in c) item.title = c.title;
    if ('done' in c) item.state = c.done ? 'done' : 'open';
    if ('notes' in c) Object.assign(read, { notes: c.notes, version: answer?.version ?? read.version });
    let gone = false;
    if ('start' in c) {
      if ('start' in read) Object.assign(read, { start: c.start, end: c.end });
      // A project's days on the calendar are its own and its tasks': the next answer says them.
      if (item.type !== 'project') {
        const [first, last] = [c.start || c.end, c.end || c.start];
        gone = !first;
        if (first) Object.assign(item, { start: first, end: kind.dates === 'span' ? last : first });
      }
    }
    onChange(item, { gone });
  }

  const showDone = (on) => {
    check?.setAttribute('aria-pressed', String(on));
    card.dialog.toggleAttribute('data-done', on);
  };

  async function toggleDone() {
    const done = check.getAttribute('aria-pressed') !== 'true';
    showDone(done);
    // At once, as a tick in the modules: the confetti in the card, over the calendar.
    if (done) celebrate(check);
    check.disabled = true;
    card.showError(null);
    try {
      await save({ done });
    } catch (err) {
      showDone(!done);
      card.showError(err);
    } finally {
      check.disabled = false;
    }
  }

  const open = href ? el('a', {
    class: 'kit-btn kit-btn--quiet cal-card__open', href,
    // Followed (here, or by Work's window): the card is done. With a key held it opens elsewhere and stays.
    onClick: (ev) => { if (!(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button > 0)) card.close(); },
  }, icon('external'), el('span', { text: t('calendar.card.open', { name }) })) : null;

  card = formDialog({
    className: 'cal-card',
    width: '460px',
    // The dialog's name; what shows on top is where it is.
    title: item.title,
    header,
    content: el('div', { class: 'cal-card__body' },
      el('div', { class: 'cal-card__head' }, check, title),
      dates,
      seriesHint,
      notes ? field(t(`calendar.card.${kind.notes}`), notes) : null),
    actions: [{ label: t('kit.save'), primary: true, submit: true }],
    errorText,
    async onSubmit() {
      const c = changes();
      return Object.keys(c).length ? save(c) : undefined;
    },
  });
  const { dialog, form } = card;
  if (module.color) dialog.style.setProperty('--module', module.color);
  // Delete, for a day of a series (a day ahead, or a task that repeats once read): it asks which.
  const remove = item.module === 'tasks' ? el('button', {
    type: 'button', class: 'kit-btn kit-btn--quiet kit-btn--danger-quiet cal-card__delete', hidden: !inSeries(),
    onClick: () => deleteDay(),
  }, icon('trash'), el('span', { text: t('kit.delete') })) : null;
  dialog.toggleAttribute('data-done', item.state === 'done');
  const footer = dialog.querySelector('.kit-dialog__footer');
  const saveButton = footer.querySelector('button[type="submit"]');
  if (open) footer.prepend(open);
  if (remove) footer.prepend(remove);
  // Save once something changed.
  const refresh = () => { saveButton.disabled = !Object.keys(changes()).length; };
  saveButton.hidden = !kind.title && !notes;
  refresh();
  form.addEventListener('input', refresh);
  form.addEventListener('change', refresh);
  if (kind.title) requestAnimationFrame(() => fit(title));

  // What the calendar didn't bring (notes, a project's own days, whether one may write), then the fields.
  const readPath = kind.readPath ? kind.readPath(item) : kind.path?.(item);
  /** What the module has of it, into the fields that weren't typed over meanwhile. */
  function readModule() {
    if (!readPath || !kind.read) return;
    api.get(readPath).then((answer) => {
      if (!dialog.open) return;
      const was = read;
      read = kind.read(answer);
      if (notes && (!('notes' in was) || notes.value === was.notes)) {
        notes.value = read.notes ?? '';
        notes.disabled = false;
        notes.placeholder = '';
      }
      // A project's own days, unless they were typed over meanwhile.
      if ('start' in read && start.value === (was.start ?? item.start) && end.value === (was.end ?? item.end)) {
        start.value = read.start;
        end.value = read.end;
      }
      // A task read as repeating gets Delete for its day; one that doesn't, or done, keeps none.
      if (remove) remove.hidden = !inSeries();
      // Someone who may only look: the card shows and its link opens, nothing is written.
      if (read.looking) {
        for (const node of [check, start, end, notes]) if (node) node.disabled = true;
        if (kind.title) title.readOnly = true;
        saveButton.hidden = true;
        if (remove) remove.hidden = true;
      }
      refresh();
    }, (err) => {
      if (!dialog.open) return;
      if (notes) notes.placeholder = '';
      card.showError(err);
    });
  }
  readModule();

  /**
   * The item as it is now, changed somewhere else (another device, a module's window): what
   * wasn't typed over here shows it, and what the module has is read again.
   */
  card.update = (fresh) => {
    if (!dialog.open) return;
    const typed = changes();
    Object.assign(item, fresh);
    if (kind.title && !('title' in typed) && title.value !== item.title) {
      title.value = item.title;
      fit(title);
    }
    // A project's own days are the module's: readModule() says them.
    if (start && !('start' in typed) && !('start' in read)) {
      start.value = item.start;
      if (end) end.value = item.end;
    }
    if (kind.dates === 'fixed') dates.querySelector('.cal-card__when > span > span')?.replaceChildren(when(item));
    if (!check?.disabled) showDone(item.state === 'done');
    readModule();
    refresh();
  };
  return card;
}

/** A title's box as tall as its lines. */
function fit(area) {
  area.style.height = 'auto';
  area.style.height = `${area.scrollHeight}px`;
}
