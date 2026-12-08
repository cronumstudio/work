/**
 * Opening the sale, on the whole of Work: the accounts of the early access get their grant, the
 * date of the early access moves to the day of the sale, and from then on each module's sweep, the
 * plans, the prices and what the site is told. The real server on one database, started again for
 * each day (test/fixtures/clock.js), and the real sweeps a host runs when it starts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { chooseModules } from '../server/modules.js';
import { startApp, client, fakeServer } from '../server/suite/tools/test-kit.mjs';
import { ID as PAY_ID, SECRET as PAY_SECRET } from '../server/suite/test/fake-provider.js';
import { signPayload } from '../server/suite/billing.js';
import { PRICES } from './fake-billing.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SERVER = path.join(ROOT, 'server', 'index.js');
const PASSWORD = 'work-test-password';
const HOOKS = [new URL('./fake-billing.js', import.meta.url).href, new URL('./fixtures/clock.js', import.meta.url).href];
const { modules: MOUNTED } = chooseModules('', new URL('../', import.meta.url));

const GRANT_ENDS = '2026-12-31T22:59:59.000Z';
const LONG_AGO = '2026-08-01T10:00:00.000Z';
const TODAY_VARS = { EARLY_ACCESS_UNTIL: '2026-12-31' };
const SALE_VARS = { EARLY_ACCESS_UNTIL: '2026-11-10', FOUNDER_JOIN_UNTIL: '2026-12-01', FOUNDER_OFFER_UNTIL: '2026-12-01' };

/** Someone's things, every one of them old enough to go on Free. */
function seed(db, owner) {
  const insert = (sql, ...values) => Number(db.prepare(sql).run(...values).lastInsertRowid);
  const list = insert('INSERT INTO lists (owner_id, name) VALUES (?, ?)', owner, 'Old list');
  db.prepare('INSERT INTO tasks_tasks (list_id, title, done, completed_at) VALUES (?, ?, 1, ?)').run(list, 'done', LONG_AGO);
  db.prepare('INSERT INTO tasks_tasks (list_id, title, deleted_at) VALUES (?, ?, ?)').run(list, 'in the trash', '2026-08-01 10:00:00');
  db.prepare('INSERT INTO tasks_tasks (list_id, title) VALUES (?, ?)').run(list, 'still to do');
  const notebook = insert('INSERT INTO notebooks (owner_id, created_at, updated_at) VALUES (?, ?, ?)', owner, LONG_AGO, LONG_AGO);
  const note = insert('INSERT INTO notes (notebook_id, number, created_at, updated_at) VALUES (?, 1, ?, ?)', notebook, LONG_AGO, LONG_AGO);
  db.prepare('INSERT INTO notes (notebook_id, number, created_at, updated_at, deleted_at) VALUES (?, 2, ?, ?, ?)').run(notebook, LONG_AGO, LONG_AGO, LONG_AGO);
  db.prepare('INSERT INTO note_versions (note_id, version, body, created_at) VALUES (?, 1, ?, ?)').run(note, 'before', LONG_AGO);
  const project = insert("INSERT INTO projects_projects (owner_id, name, status, finished_at) VALUES (?, ?, 'archived', ?)", owner, 'Archived', LONG_AGO);
  db.prepare('INSERT INTO projects_tasks (project_id, title) VALUES (?, ?)').run(project, 'open in an archived project');
  db.prepare("INSERT INTO next_projects (owner_id, name, created_at, last_activity_at, status, closed_at) VALUES (?, ?, ?, ?, 'closed', ?)").run(owner, 'Closed', LONG_AGO, LONG_AGO, LONG_AGO);
}

/** What is left of someone's things: { done, trash, open, versions, notesTrash, archived, warned, nextClosed }. */
function left(db, owner) {
  const count = (sql) => Number(db.prepare(sql).get(owner).n);
  return {
    done: count('SELECT COUNT(*) AS n FROM tasks_tasks t JOIN lists l ON l.id = t.list_id WHERE l.owner_id = ? AND t.done = 1'),
    trash: count('SELECT COUNT(*) AS n FROM tasks_tasks t JOIN lists l ON l.id = t.list_id WHERE l.owner_id = ? AND t.deleted_at IS NOT NULL'),
    open: count('SELECT COUNT(*) AS n FROM tasks_tasks t JOIN lists l ON l.id = t.list_id WHERE l.owner_id = ? AND t.done = 0 AND t.deleted_at IS NULL'),
    versions: count('SELECT COUNT(*) AS n FROM note_versions v JOIN notes n ON n.id = v.note_id JOIN notebooks b ON b.id = n.notebook_id WHERE b.owner_id = ?'),
    notesTrash: count('SELECT COUNT(*) AS n FROM notes n JOIN notebooks b ON b.id = n.notebook_id WHERE b.owner_id = ? AND n.deleted_at IS NOT NULL'),
    archived: count("SELECT COUNT(*) AS n FROM projects_projects WHERE owner_id = ? AND status = 'archived'"),
    warned: count("SELECT COUNT(*) AS n FROM projects_projects WHERE owner_id = ? AND status = 'archived' AND warned_at IS NOT NULL"),
    nextClosed: count("SELECT COUNT(*) AS n FROM next_projects WHERE owner_id = ? AND status = 'closed'"),
  };
}

const ALL = { done: 1, trash: 1, open: 1, versions: 1, notesTrash: 1, archived: 1, warned: 0, nextClosed: 1 };

test('opening the sale: the grants first, then the date, and nothing goes until its days have passed', async (t) => {
  if (!['tasks', 'notes', 'projects', 'next'].every((name) => MOUNTED.some((m) => m.mount === name))) return t.skip('needs the four modules checked out');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'work-opening-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 5 }));
  const pay = await fakeServer((req, res, { url, json }) => (req.method === 'POST' && url.pathname === '/checkouts'
    ? json(200, { data: { url: 'https://pay.example/1' } }) : json(200, { data: {} })));
  t.after(pay.close);

  /** Work on a day, until `use` is done; the database, read with `read`, once it has stopped. */
  async function on(day, vars, use = async () => {}) {
    fs.rmSync(path.join(dataDir, '.swept'), { force: true });
    const app = await startApp(SERVER, {
      dataDir,
      env: {
        ADMIN_USER: 'admin', ADMIN_PASSWORD: PASSWORD, MODULES: '', PLANS: 'cronum-work', EARLY_ACCESS_PLAN: 'pro',
        FOUNDER_OFFER_UNTIL: '2027-02-01', BILLING_PROVIDER: PAY_ID, FAKEPAY_SECRET: PAY_SECRET, FAKEPAY_API_BASE: pay.url, TEST_NOW: day,
        NODE_OPTIONS: [process.env.NODE_OPTIONS, ...HOOKS.map((hook) => `--import=${hook}`)].filter(Boolean).join(' '),
        ...vars,
      },
    });
    try {
      assert.equal(app.down, '', `${day}: ${app.down}\n${app.log}`);
      const start = Date.now();
      while (!fs.existsSync(path.join(dataDir, '.swept'))) {
        assert.ok(Date.now() - start < 20000, `${day}: the sweeps never ran\n${app.log}`);
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      const signIn = async (username, password) => {
        const as = client(app.base, { cookieName: 'work_sid', headers: { Origin: app.base } });
        assert.equal((await as('POST', '/api/auth/login', { username, password })).status, 200, `${username} signs in`);
        return as;
      };
      const admin = await signIn('admin', PASSWORD);
      const join = async (username) => {
        const made = await admin('POST', '/api/admin/users', { username, password: `${username}-password-12`, display_name: username });
        assert.equal(made.status, 201, JSON.stringify(made.data));
        return signIn(username, `${username}-password-12`);
      };
      /** The provider's word that someone's yearly Pro is paid until `periodEnd`: a purchase, and each renewal after it. */
      const paidUntil = async (username, periodEnd) => {
        const { id } = (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === username);
        const body = JSON.stringify([{
          id: `evt_${username}_${day}`, type: 'subscription', occurredAt: day, subject: { type: 'user', id }, customer: `ctm_${username}`,
          ref: `sub_${username}`, product: 'pro-yearly', status: 'active', periodEnd,
        }]);
        const res = await fetch(`${app.base}/api/billing/webhook`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Suite-Signature': signPayload(PAY_SECRET, body, Date.parse(day)) }, body,
        });
        assert.equal(res.status, 200, await res.clone().text());
      };
      return await use({ admin, join, signIn, paidUntil, site: async () => (await fetch(`${app.base}/api/early-access`)).json() });
    } finally {
      await app.stop();
    }
  }

  const database = (read) => {
    const db = new DatabaseSync(path.join(dataDir, 'work.db'));
    try { return read(db); } finally { db.close(); }
  };

  // Today: the accounts of the early access, each with things of long ago.
  const ids = {};
  await on('2026-11-09T10:00:00Z', TODAY_VARS, async ({ admin, join }) => {
    for (const name of ['ana', 'bob']) {
      await join(name);
      ids[name] = (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === name).id;
    }
  });
  database((db) => { seed(db, ids.ana); seed(db, ids.bob); });

  // Before the date moves: nothing has gone, nothing is sold, and each gets a grant, once.
  await on('2026-11-09T11:00:00Z', TODAY_VARS, async ({ admin, signIn, site }) => {
    assert.deepEqual(await site(), { active: true, plan: 'pro', until: '2026-12-31T00:00:00.000Z', last_day: '2026-12-30', founder_last_day: null });
    const ana = await signIn('ana', 'ana-password-12');
    assert.equal((await ana('POST', '/api/billing/checkout', { product: 'pro-yearly' })).data.error, 'not_on_sale');
    assert.deepEqual(pick((await admin('GET', '/api/admin/early-access')).data), { accounts: 2, kept: 0, left: 2 });
    assert.deepEqual(pick((await admin('POST', '/api/admin/early-access/keep', { ends_at: GRANT_ENDS })).data), { accounts: 2, kept: 2, left: 0 });
    const again = await admin('POST', '/api/admin/early-access/keep', { ends_at: GRANT_ENDS });
    assert.deepEqual([again.data.added, again.data.moved], [0, 0], 'pressed twice, nothing twice');
    assert.equal((await admin('GET', `/api/admin/users/${ids.ana}/grants`)).data.grants.length, 1);
  });
  database((db) => assert.deepEqual(left(db, ids.ana), ALL));

  // Bob stands for an account that reached the day with no grant: what the order keeps from happening.
  database((db) => db.prepare("DELETE FROM entitlement_grants WHERE subject_type = 'user' AND subject_id = ?").run(ids.bob));

  // The sale opens.
  await on('2026-11-10T00:30:00Z', SALE_VARS, async ({ admin, join, signIn, paidUntil, site }) => {
    assert.deepEqual(await site(), { active: false, plan: 'pro', until: '2026-11-10T00:00:00.000Z', last_day: '2026-11-09', founder_last_day: '2026-11-30' });
    const ana = await signIn('ana', 'ana-password-12');
    const plan = (await ana('GET', '/tasks/api/me/entitlements')).data;
    assert.deepEqual([plan.plan.id, plan.ends], ['pro', GRANT_ENDS], 'Ana keeps Pro, until her grant ends');
    const products = (await ana('GET', '/api/billing/products')).data;
    assert.deepEqual([products.on_sale, products.founder, products.founder_until], [true, true, '2026-12-01T00:00:00.000Z']);
    pay.requests.length = 0;
    assert.equal((await ana('POST', '/api/billing/checkout', { product: 'pro-yearly' })).status, 200, 'she pays now, at the founder’s price');
    assert.equal(pay.requests.find((r) => r.path === '/checkouts').body.price, PRICES['pro-yearly'].founderPrice);

    const zoe = await join('zoe');
    assert.equal((await zoe('GET', '/notes/api/me/entitlements')).data.plan.id, 'free', 'a new account starts on Free');
    assert.equal((await zoe('GET', '/api/billing/products')).data.founder, true, 'and, by the offer, at the founder’s price');
    pay.requests.length = 0;
    assert.equal((await zoe('POST', '/api/billing/checkout', { product: 'pro-yearly' })).status, 200);
    assert.equal(pay.requests.find((r) => r.path === '/checkouts').body.price, PRICES['pro-yearly'].founderPrice);
    await paidUntil('zoe', '2027-11-10T10:00:00Z');
    assert.equal((await zoe('GET', '/notes/api/me/entitlements')).data.plan.id, 'pro', 'bought in the offer, Pro at once');

    const state = (await admin('POST', '/api/admin/early-access/keep', { ends_at: GRANT_ENDS })).data;
    assert.deepEqual([state.added, state.accounts], [1, 2], 'pressed again it reaches whoever was in the early access, and never a new account');
  });
  database((db) => {
    assert.deepEqual(left(db, ids.ana), ALL, 'with a grant, nothing goes');
    assert.deepEqual(left(db, ids.bob), { done: 0, trash: 0, open: 1, versions: 0, notesTrash: 0, archived: 1, warned: 1, nextClosed: 0 },
      'without one, all at once: why the grants go first');
  });

  // The offer over: the banner goes, and nobody buys at the founder's price, not even who was in the early access.
  await on('2026-12-01T00:30:00Z', SALE_VARS, async ({ join, signIn, site }) => {
    assert.equal((await site()).founder_last_day, null);
    assert.equal((await (await join('yago'))('GET', '/api/billing/products')).data.founder, false);
    const ana = await signIn('ana', 'ana-password-12');
    const products = (await ana('GET', '/api/billing/products')).data;
    assert.deepEqual([products.on_sale, products.founder, products.founder_until], [true, false, null]);
    pay.requests.length = 0;
    assert.equal((await ana('POST', '/api/billing/checkout', { product: 'pro-yearly' })).status, 200);
    assert.equal(pay.requests.find((r) => r.path === '/checkouts').body.price, PRICES['pro-yearly'].price, 'she didn’t buy in time');
  });

  // The grant over, and the days of Free, counted from its end. Who bought in the offer goes on.
  await on('2027-01-07T12:00:00Z', SALE_VARS, async ({ signIn }) => {
    assert.equal((await (await signIn('ana', 'ana-password-12'))('GET', '/projects/api/me/entitlements')).data.plan.id, 'free');
    assert.equal((await (await signIn('zoe', 'zoe-password-12'))('GET', '/projects/api/me/entitlements')).data.plan.id, 'pro');
  });
  database((db) => assert.deepEqual(left(db, ids.ana), ALL, 'less than 7 days on Free: the versions stay'));

  await on('2027-01-08T00:30:00Z', SALE_VARS);
  database((db) => assert.deepEqual(left(db, ids.ana), { ...ALL, versions: 0 }, 'past 7 days: the versions go, and only they'));

  await on('2027-03-31T12:00:00Z', SALE_VARS);
  database((db) => assert.deepEqual(left(db, ids.ana), { ...ALL, versions: 0 }, 'less than 90 days: the rest stays'));

  await on('2027-04-01T00:30:00Z', SALE_VARS);
  database((db) => assert.deepEqual(left(db, ids.ana), { done: 0, trash: 0, open: 1, versions: 0, notesTrash: 0, archived: 1, warned: 1, nextClosed: 0 },
    'past 90 days: what is done and in the trash goes; the archived project is warned of'));

  await on('2027-04-08T01:00:00Z', SALE_VARS);
  database((db) => assert.equal(left(db, ids.ana).archived, 0, 'a week after its warning, the archived project goes'));

  // A year on, with the offer long over, what was bought in it renews; the year after, still Pro.
  await on('2027-11-09T12:00:00Z', SALE_VARS, ({ paidUntil }) => paidUntil('zoe', '2028-11-10T10:00:00Z'));
  await on('2028-11-01T12:00:00Z', SALE_VARS, async ({ signIn }) => {
    assert.equal((await (await signIn('zoe', 'zoe-password-12'))('GET', '/tasks/api/me/entitlements')).data.plan.id, 'pro');
  });
  return undefined;
});

const pick = ({ accounts, kept, left: missing }) => ({ accounts, kept, left: missing });
