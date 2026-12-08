/**
 * The sample data in Cronum Work running (server/index.js `sampleData`, suite-core sample-data.js):
 * two examples to choose from, each one story that every module tells its part of, in each of
 * Work's five languages, linked across modules, shown by the daily summary, and taken away whole,
 * leaving what the person has outside it.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { chooseModules } from '../server/modules.js';
import { startApp, client } from '../server/suite/tools/test-kit.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SERVER = path.join(ROOT, 'server', 'index.js');
const PASSWORD = 'work-test-password';
const LANGUAGES = ['en', 'es', 'fr', 'de', 'it'];
const EXAMPLES = ['cafe', 'app'];
const { modules: MOUNTED } = chooseModules('', new URL('../', import.meta.url));
/** The modules that give an example: the four apps (Croc, the game, has none). */
const APPS = MOUNTED.map((m) => m.mount).filter((mount) => mount !== 'croc');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const catalogOf = (mount, lang) => read(`modules/${mount}/public/i18n/${lang}.json`);

/** What each example writes, by the module's keys: names checked in the database in every language. */
const NAMES = {
  cafe: {
    tasks: ['sample.cafe.list', 'sample.cafe.task.electrician', 'sample.cafe.task.countdown'],
    projects: ['sample.cafe.project', 'sample.cafe.task.electrical', 'sample.cafe.task.opening'],
    next: ['sample.cafe.project', 'sample.cafe.step.found'],
    note: 'sample.cafe.note.menu',
    myDay: ['sample.cafe.task.electrician', 'sample.cafe.task.buns', 'sample.home.laundry'],
    overdue: 'sample.cafe.task.insurance',
    list: 'sample.cafe.list',
  },
  app: {
    tasks: ['sample.app.list', 'sample.app.task.review', 'sample.app.task.bugs'],
    projects: ['sample.app.project', 'sample.app.task.login', 'sample.app.task.launch'],
    next: ['sample.app.project', 'sample.app.step.idea'],
    note: 'sample.app.note.scope',
    myDay: ['sample.app.task.review', 'sample.app.task.releaseNotes', 'sample.home.laundry'],
    overdue: 'sample.app.task.certificate',
    list: 'sample.app.list',
  },
};

async function startWork(t) {
  const app = await startApp(SERVER, { prefix: 'work-sample-', env: { ADMIN_USER: 'admin', ADMIN_PASSWORD: PASSWORD, MODULES: '' } });
  t.after(app.stop);
  if (app.down) throw new Error(`Cronum Work did not start: ${app.down}\n${app.log}`);
  const as = client(app.base, { cookieName: 'work_sid', headers: { Origin: app.base } });
  assert.equal((await as('POST', '/api/auth/login', { username: 'admin', password: PASSWORD })).status, 200);
  return { as, dir: app.dataDir };
}

const open = (dir, options = {}) => new DatabaseSync(path.join(dir, 'work.db'), options);

/** How many rows of the person's there are in the modules' main tables, to compare before and after. */
function snapshot(dir) {
  const db = open(dir, { readOnly: true });
  try {
    const count = (sql) => db.prepare(sql).get().n;
    return {
      tasks: count('SELECT COUNT(*) AS n FROM tasks_tasks'),
      lists: count('SELECT COUNT(*) AS n FROM lists'),
      groups: count('SELECT COUNT(*) AS n FROM list_groups'),
      notes: count('SELECT COUNT(*) AS n FROM notes'),
      notebooks: count('SELECT COUNT(*) AS n FROM notebooks'),
      projects: count('SELECT COUNT(*) AS n FROM projects_projects'),
      projectTasks: count('SELECT COUNT(*) AS n FROM projects_tasks'),
      next: count('SELECT COUNT(*) AS n FROM next_projects'),
      entries: count('SELECT COUNT(*) AS n FROM entries'),
      links: count('SELECT COUNT(*) AS n FROM host_links'),
    };
  } finally {
    db.close();
  }
}

/** The titles the example wrote, read from the database. */
function titles(dir) {
  const db = open(dir, { readOnly: true });
  try {
    const all = (sql) => db.prepare(sql).all().map((row) => row.t);
    return new Set([
      ...all('SELECT title AS t FROM tasks_tasks'), ...all('SELECT name AS t FROM lists'),
      ...all('SELECT title AS t FROM notes'), ...all('SELECT name AS t FROM notebooks'),
      ...all('SELECT name AS t FROM projects_projects'), ...all('SELECT title AS t FROM projects_tasks'),
      ...all('SELECT name AS t FROM next_projects'), ...all('SELECT done_title AS t FROM entries'),
    ]);
  } finally {
    db.close();
  }
}

test('Work offers two examples, named in its catalog in every language', () => {
  for (const lang of LANGUAGES) {
    const catalog = read(`public/i18n/${lang}.json`);
    for (const id of EXAMPLES) {
      for (const part of ['title', 'hint']) assert.ok(catalog[`samples.${id}.${part}`], `${lang}: samples.${id}.${part}`);
    }
  }
});

test('Settings add either example in every module, in each of the five languages, and take it away whole', async (t) => {
  const { as, dir } = await startWork(t);
  assert.deepEqual(APPS, ['tasks', 'notes', 'projects', 'next'], 'the four apps are checked out');
  const before = snapshot(dir);
  const status = await as('GET', '/api/me/sample-data');
  assert.equal(status.status, 200);
  assert.deepEqual(status.data, { present: false, example: null, modules: [], available: APPS, examples: EXAMPLES });

  for (const example of EXAMPLES) {
    const names = NAMES[example];
    for (const lang of LANGUAGES) {
      const added = await as('POST', '/api/me/sample-data', { locale: lang, example });
      assert.equal(added.status, 201, `${example} ${lang}: ${JSON.stringify(added.data)}`);
      assert.equal(added.data.example, example);
      assert.deepEqual(added.data.modules, APPS, `${example} ${lang}: every module gave its part`);
      assert.deepEqual(added.data.failed, [], `${example} ${lang}`);
      assert.ok(added.data.links >= 10, `${example} ${lang}: the story is linked across modules (${added.data.links})`);
      // Each module's names come from its own catalog in that language.
      const written = titles(dir);
      for (const mount of ['tasks', 'projects', 'next']) {
        const catalog = catalogOf(mount, lang);
        for (const key of names[mount]) assert.ok(written.has(catalog[key]), `${example} ${lang}: ${mount} ${key} = ${catalog[key]}`);
      }
      // Notes' titles are each body's first heading.
      const heading = catalogOf('notes', lang)[names.note].split('\n')[0].replace(/^#\s*/, '');
      assert.ok(written.has(heading), `${example} ${lang}: notes ${heading}`);

      // The daily summary has the example's day: My Day and one overdue.
      const day = await as('GET', '/api/day');
      assert.equal(day.status, 200);
      const tasks = catalogOf('tasks', lang);
      const today = day.data.today.filter((item) => item.module === 'tasks').map((item) => item.title);
      for (const key of names.myDay) assert.ok(today.includes(tasks[key]), `${example} ${lang}: today has ${tasks[key]}`);
      assert.ok(day.data.overdue.some((item) => item.title === tasks[names.overdue]), `${example} ${lang}: one overdue`);

      assert.equal((await as('POST', '/api/me/sample-data', { locale: lang, example })).status, 409, `${example} ${lang}: one at a time`);
      const removed = await as('DELETE', '/api/me/sample-data');
      assert.equal(removed.status, 200);
      assert.deepEqual({ ...removed.data, removed: removed.data.removed > 0 }, { present: false, removed: true, failed: [] }, `${example} ${lang}`);
      assert.deepEqual(snapshot(dir), before, `${example} ${lang}: nothing of the example is left, and the account’s own lists are as they were`);
    }
  }
  assert.equal((await as('POST', '/api/me/sample-data', { example: 'castle' })).status, 400, 'an example Work doesn’t have');
});

test('taking it away takes what the person put inside the example, and leaves what they have outside it', async (t) => {
  const { as, dir } = await startWork(t);
  assert.equal((await as('POST', '/api/me/sample-data', { locale: 'es', example: 'app' })).status, 201);
  const db = open(dir);
  const sampleList = db.prepare('SELECT id FROM lists WHERE name = ?').get(catalogOf('tasks', 'es')[NAMES.app.list]).id;
  const ownList = db.prepare('SELECT id FROM lists WHERE id <> ? ORDER BY id LIMIT 1').get(sampleList).id;
  db.close();
  // A task of their own inside the example’s list, and one in a list of their own, through Tasks' API.
  const inside = await as('POST', `/tasks/api/lists/${sampleList}/tasks`, { title: 'Mine, inside the example' });
  const outside = await as('POST', `/tasks/api/lists/${ownList}/tasks`, { title: 'Mine, outside it' });
  assert.ok([200, 201].includes(inside.status) && [200, 201].includes(outside.status), JSON.stringify([inside.data, outside.data]));
  const removed = await as('DELETE', '/api/me/sample-data');
  assert.equal(removed.status, 200);
  const left = open(dir, { readOnly: true });
  try {
    const titleIs = (title) => left.prepare('SELECT 1 AS x FROM tasks_tasks WHERE title = ?').get(title);
    assert.ok(!titleIs('Mine, inside the example'), 'what was put inside the example goes with it');
    assert.ok(!left.prepare('SELECT 1 AS x FROM lists WHERE id = ?').get(sampleList), 'and so does its list');
    assert.ok(titleIs('Mine, outside it'), 'what is outside it stays');
    assert.equal(left.prepare('SELECT COUNT(*) AS n FROM notes').get().n, 0, 'the other modules’ example went too');
  } finally {
    left.close();
  }
  assert.equal((await as('GET', '/api/me/sample-data')).data.present, false);
});
