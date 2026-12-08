/**
 * The calendar's arithmetic (public/js/calendar-layout.js): the days a month
 * and a week show, where the week starts, where each item goes in a week row
 * and what doesn't fit in a day.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
// The page's days come from the web kit (../suite/days.js), found on disk here.
import '../server/suite/tools/web-resolve.mjs';

const {
  addDays, daysBetween, todayOf, firstDayOf, startOfWeek, monthOf, rangeOf, step,
  visibleItems, itemsOn, layWeek, agendaOf, weeksFrom, monthMostIn, itemKey, MONTH_WEEKS,
} = await import('../public/js/calendar-layout.js');

/** An item of `module`, from `start` to `end` (the same day when left out). */
const item = (id, start, end = start, extra = {}) => ({ module: 'tasks', type: 'task', id, title: `#${id}`, start, end, state: 'open', ...extra });

test('days: written as YYYY-MM-DD, counted without zones or summer time', () => {
  assert.equal(addDays('2026-10-24', 2), '2026-10-26', 'over the night the clocks go back');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29', 'a leap year');
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
  assert.equal(daysBetween('2026-11-05', '2026-11-03'), -2);
  assert.equal(todayOf(new Date(2026, 0, 5, 23, 59)), '2026-01-05', 'the device’s own day');
});

test('the week starts on Sunday in English and on Monday in the others', () => {
  assert.equal(firstDayOf('en'), 0);
  assert.equal(firstDayOf('en-GB'), 0);
  for (const lang of ['es', 'de', 'fr', 'it']) assert.equal(firstDayOf(lang), 1, lang);
  // Thursday 5 November 2026.
  assert.equal(startOfWeek('2026-11-05', 1), '2026-11-02', 'its Monday');
  assert.equal(startOfWeek('2026-11-05', 0), '2026-11-01', 'its Sunday');
  assert.equal(startOfWeek('2026-11-01', 1), '2026-10-26', 'a Sunday is the end of a Monday’s week');
  assert.equal(startOfWeek('2026-11-02', 1), '2026-11-02', 'a Monday starts its own');
});

test('a month shows six weeks from the week of its first day; a week, its seven days', () => {
  const nov = rangeOf('month', '2026-11-18', 1);
  assert.equal(nov.weeks.length, MONTH_WEEKS);
  assert.ok(nov.weeks.every((week) => week.length === 7));
  assert.equal(nov.from, '2026-10-26', 'the Monday before Sunday 1 November');
  assert.equal(nov.to, '2026-12-06');
  assert.equal(daysBetween(nov.from, nov.to), 41);
  assert.deepEqual([nov.first, nov.last], ['2026-11-01', '2026-11-30']);
  assert.equal(nov.weeks[1][0], '2026-11-02', 'each row a week');

  const sunday = rangeOf('month', '2026-11-18', 0);
  assert.equal(sunday.from, '2026-11-01', 'starting on Sunday, 1 November opens the grid');
  assert.equal(sunday.to, '2026-12-12');

  const feb = rangeOf('month', '2027-02-01', 1);
  assert.equal(feb.from, '2027-02-01', 'a month that starts on a Monday starts the grid');
  assert.equal(feb.last, '2027-02-28');

  const week = rangeOf('week', '2026-11-05', 1);
  assert.deepEqual([week.from, week.to, week.weeks.length], ['2026-11-02', '2026-11-08', 1]);
  assert.deepEqual([week.first, week.last], [week.from, week.to]);

  assert.equal(step('month', '2026-11-18', 1), '2026-12-01', 'a month on: its first');
  assert.equal(step('month', '2026-01-31', -1), '2025-12-01', 'and back over the year');
  assert.equal(step('week', '2026-11-05', -1), '2026-10-29');
  assert.equal(monthOf('2026-03-31', -1), '2026-02-01');
});

test('the filters: a module hidden, only mine, done ones shown or not', () => {
  const items = [
    item(1, '2026-11-03', undefined, { mine: true }),
    item(2, '2026-11-03', undefined, { mine: false }),
    item(3, '2026-11-03', undefined, { state: 'done' }),
    { ...item(4, '2026-11-03'), module: 'notes', type: 'daily' },
  ];
  const ids = (list) => list.map((i) => i.id);
  assert.deepEqual(ids(visibleItems(items)), [1, 2, 3, 4], 'everything, by default');
  assert.deepEqual(ids(visibleItems(items, { hidden: ['notes'] })), [1, 2, 3]);
  assert.deepEqual(ids(visibleItems(items, { mine: true })), [1, 3, 4], 'an item that says nothing of whose is the person’s');
  assert.deepEqual(ids(visibleItems(items, { done: false })), [1, 2, 4]);
  assert.deepEqual(ids(itemsOn([item(5, '2026-11-01', '2026-11-10'), item(6, '2026-11-04')], '2026-11-04')), [5, 6]);
});

test('a week row: each item in the first lane free on all its days, a span cut at the row’s edges', () => {
  const { weeks } = rangeOf('month', '2026-11-01', 1);
  // Wednesday 4 to Tuesday 10 November: two segments, one in each row.
  const span = item(1, '2026-11-04', '2026-11-10');
  const rows = [weeks[1], weeks[2]].map((days) => layWeek([span, item(2, '2026-11-04'), item(3, '2026-11-09')], days));

  const [first] = rows[0].segments;
  assert.equal(first.item.id, 1, 'the longest of a day first');
  assert.deepEqual([first.col, first.span, first.lane, first.starts, first.ends], [2, 5, 0, true, false], 'Wednesday to Sunday, going on');
  const second = rows[1].segments.find((seg) => seg.item.id === 1);
  assert.deepEqual([second.col, second.span, second.lane, second.starts, second.ends], [0, 2, 0, false, true], 'Monday and Tuesday, from before');
  assert.equal(rows[0].segments.find((seg) => seg.item.id === 2).lane, 1, 'under the span on its day');
  assert.equal(rows[1].segments.find((seg) => seg.item.id === 3).lane, 1);
  assert.equal(rows[0].lanes, 2);

  // A day with room: one item later in a lane already used earlier in the week goes in it.
  const reuse = layWeek([item(4, '2026-11-02', '2026-11-03'), item(5, '2026-11-05')], weeks[1]);
  assert.deepEqual(reuse.segments.map((seg) => seg.lane), [0, 0]);
  assert.equal(layWeek([item(6, '2026-12-20')], weeks[1]).segments.length, 0, 'another week’s item');
});

test('a day with more than fits: max − 1 lanes and “+N”, a span in the last lane hidden where a day of it has more', () => {
  const days = rangeOf('week', '2026-11-02', 1).weeks[0];
  // Monday: five of a day, with room for three. Tuesday: one. A span from Monday to Tuesday.
  const items = [
    item(1, '2026-11-02', '2026-11-03'),
    item(2, '2026-11-02'), item(3, '2026-11-02'), item(4, '2026-11-02'), item(5, '2026-11-02'),
    item(6, '2026-11-03'),
  ];
  const { segments, more, lanes } = layWeek(items, days, { max: 3 });
  const shown = segments.filter((seg) => !seg.hidden).map((seg) => seg.item.id);
  assert.deepEqual(shown, [1, 2, 6], 'two lanes on Monday, the third for “+N”');
  assert.deepEqual(more, [3, 0, 0, 0, 0, 0, 0], 'three more on Monday');
  assert.equal(lanes, 3);

  // A span in the last lane, over a day that overflows, gives way there and on its other days.
  // Monday–Tuesday in lane 0; Tuesday–Thursday in lane 1, the last; two more on Tuesday.
  const crowded = layWeek([
    item(10, '2026-11-02', '2026-11-03'), item(11, '2026-11-03', '2026-11-05'),
    item(12, '2026-11-03'), item(13, '2026-11-03'),
  ], days, { max: 2 });
  assert.deepEqual(crowded.segments.map((seg) => [seg.item.id, seg.lane]), [[10, 0], [11, 1], [12, 2], [13, 3]]);
  assert.deepEqual(crowded.segments.filter((seg) => seg.hidden).map((seg) => seg.item.id), [11, 12, 13]);
  assert.deepEqual(crowded.more, [0, 3, 1, 1, 0, 0, 0], 'what is hidden counts on each of its days');

  // Everything fits: nothing hidden, and no lanes kept for “+N”.
  const roomy = layWeek(items, days, { max: 6 });
  assert.deepEqual(roomy.more, [0, 0, 0, 0, 0, 0, 0]);
  assert.equal(roomy.lanes, 5);
  assert.equal(layWeek(items, days).segments.some((seg) => seg.hidden), false, 'no limit, nothing hidden');
});

test('what goes behind is laid after the rest: a phase of weeks leaves a day’s tasks the first lanes', () => {
  const days = rangeOf('week', '2026-10-26', 1).weeks[0];
  // A project and a phase from long before, two tasks of this week, room for three lanes.
  const items = [
    item(1, '2026-07-13', '2026-10-29', { module: 'projects', type: 'project' }),
    item(2, '2026-10-22', '2026-11-13', { module: 'projects', type: 'phase' }),
    item(3, '2026-10-27', '2026-10-29', { module: 'projects' }),
    item(4, '2026-10-28'),
  ];
  const lane = (row, id) => row.segments.find((seg) => seg.item.id === id);
  const before = layWeek(items, days, { max: 3 });
  assert.equal(lane(before, 3).hidden, true, 'without it, the task is under the project and the phase');

  const behind = (it) => it.type === 'project' || it.type === 'phase';
  const row = layWeek(items, days, { max: 3, behind });
  assert.deepEqual(row.segments.map((seg) => [seg.item.id, seg.lane]), [[3, 0], [4, 1], [2, 2], [1, 3]],
    'the tasks first, then the longest of what goes behind');
  assert.deepEqual(row.segments.filter((seg) => seg.hidden).map((seg) => seg.item.id), [2, 1], 'they give way to “+N”');
  assert.deepEqual(row.more, [2, 2, 2, 2, 1, 1, 1]);

  // In the lanes the rest leave: a phase goes in the first lane free on all its days.
  const gap = layWeek([item(5, '2026-10-26'), item(6, '2026-10-30'),
    item(7, '2026-10-27', '2026-10-29', { type: 'phase' })], days, { behind });
  assert.equal(lane(gap, 7).lane, 0, 'between Monday’s task and Friday’s');
});

test('the agenda: the days with something, a span once on its first day in the range', () => {
  const items = [
    item(1, '2026-10-20', '2026-11-04'),
    item(2, '2026-11-03'),
    item(3, '2026-11-01'),
    item(4, '2026-12-02'),
  ];
  const agenda = agendaOf(items, '2026-11-01', '2026-11-30');
  assert.deepEqual(agenda.map((d) => [d.day, d.items.map((x) => x.item.id)]), [
    ['2026-11-01', [1, 3]],
    ['2026-11-03', [2]],
  ]);
  assert.equal(agenda[0].items[0].span, true);
  assert.deepEqual(agendaOf([], '2026-11-01', '2026-11-30'), []);
});

test('the continuous month: weeks on from a day, the month most in sight, an item once across answers', () => {
  const weeks = weeksFrom('2026-10-26', 3);
  assert.equal(weeks.length, 3);
  assert.deepEqual(weeks.map((w) => [w[0], w[6]]), [['2026-10-26', '2026-11-01'], ['2026-11-02', '2026-11-08'], ['2026-11-09', '2026-11-15']]);
  assert.equal(monthMostIn(weeks), '2026-11-01', '15 days of November, 6 of October');
  assert.equal(monthMostIn(weeksFrom('2026-10-26', 1)), '2026-10-01', '6 of October, 1 of November');
  // 28 Sep – 11 Oct: 3 days of September, 11 of October.
  assert.equal(monthMostIn(weeksFrom('2026-09-28', 2)), '2026-10-01');
  // Three days of each.
  assert.equal(monthMostIn([['2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03']]), '2026-10-01', 'a tie: the earlier');
  assert.equal(itemKey(item(7, '2026-11-03')), 'tasks/task/7');
  assert.notEqual(itemKey({ module: 'projects', type: 'phase', id: 7 }), itemKey({ module: 'projects', type: 'task', id: 7 }));
});

test('a task of a list shared to look at only: its card shows it and writes nothing, as Projects’ and Notes’ do', async () => {
  const fs = await import('node:fs');
  const card = fs.readFileSync(new URL('../public/js/calendar-card.js', import.meta.url), 'utf8');
  assert.match(card, /const tasksRead = \(task\) => \(\{ notes: task\.notes \|\| '', repeat: task\.repeat \|\| null, looking: task\.permission === 'view' \}\);/);
  assert.equal((card.match(/read: tasksRead,/g) || []).length, 2, 'a task and a day ahead of one that repeats');
  // Nothing to tick, type, save or delete.
  assert.match(card, /if \(read\.looking\) \{[^}]*saveButton\.hidden = true;\s*if \(remove\) remove\.hidden = true;\s*\}/);
});
