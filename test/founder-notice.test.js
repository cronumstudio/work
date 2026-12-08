/**
 * The founder's offer on starting, on the whole of Work: the real server on the offer's real dates
 * (test/fixtures/clock.js, as test/opening.test.js), started again for each day, and the kit's own
 * code (suite-core web/plan.js offerFounder) asking it as the shell does. What the shell itself adds
 * (once a start, not over anything else) is in test/shell.test.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chooseModules } from '../server/modules.js';
import { startApp, client, fakeServer } from '../server/suite/tools/test-kit.mjs';
import { ID as PAY_ID, SECRET as PAY_SECRET } from '../server/suite/test/fake-provider.js';
import { signPayload } from '../server/suite/billing.js';
import { installFakeDom, FakeElement } from '../server/suite/test/fake-dom.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SERVER = path.join(ROOT, 'server', 'index.js');
const PASSWORD = 'work-test-password';
const HOOKS = [new URL('./fake-billing.js', import.meta.url).href, new URL('./fixtures/clock.js', import.meta.url).href];
const { modules: MOUNTED } = chooseModules('', new URL('../', import.meta.url));
const SALE_VARS = { EARLY_ACCESS_UNTIL: '2026-11-10', FOUNDER_JOIN_UNTIL: '2026-12-01', FOUNDER_OFFER_UNTIL: '2026-12-01' };
const GRANT_ENDS = '2026-12-31T22:59:59.000Z';

/* ---------------------------- the kit, under node ---------------------------- */

const document = installFakeDom();
FakeElement.prototype.focus = function focus() {};
const storage = new Map();
globalThis.sessionStorage = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};
const followed = [];
globalThis.location = { href: 'https://work.example/', origin: 'https://work.example', assign: (url) => followed.push(url) };
globalThis.window = { location: globalThis.location };

const english = JSON.parse(fs.readFileSync(new URL('../server/suite/i18n/en.json', import.meta.url), 'utf8'));
const realFetch = globalThis.fetch;
/** The account the kit's own requests go out as: a client of the real server. */
let as = null;
globalThis.fetch = async (url, init = {}) => {
  const address = String(url);
  if (/^https?:/.test(address)) return realFetch(url, init);
  if (address.startsWith('/i18n/')) return { ok: true, status: 200, json: async () => english };
  const { status, data } = await as(init.method || 'GET', address, init.body ? JSON.parse(init.body) : undefined);
  return { ok: status < 400, status, json: async () => data };
};

const { loadLanguage } = await import('../server/suite/web/i18n.js');
await loadLanguage('en', { remember: false });
const { offerFounder } = await import('../server/suite/web/plan.js');

const open = () => document.body.all().filter((node) => node.tagName === 'DIALOG' && node.open);
const closeAll = () => { for (const dialog of open()) dialog.close(); };

/** A start of the shell for someone, on the server's day: whether the offer came up. */
async function starts(account, day) {
  as = account;
  closeAll();
  const { user } = (await account('GET', '/api/auth/me')).data;
  // The stamp goes out as the dialog opens, unanswered: waited for here, as the next start is.
  const shown = await offerFounder({ user, now: Date.parse(day) });
  await new Promise((resolve) => setTimeout(resolve, 150));
  return shown;
}

test('the founder’s offer on starting: to whom, how often, and only while it lasts', async (t) => {
  if (!['tasks', 'notes', 'projects', 'next'].every((name) => MOUNTED.some((m) => m.mount === name))) return t.skip('needs the four modules checked out');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'work-founder-notice-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 5 }));
  const pay = await fakeServer((req, res, { url, json }) => (req.method === 'POST' && url.pathname === '/checkouts'
    ? json(200, { data: { url: 'https://pay.example/checkout' } }) : json(200, { data: {} })));
  t.after(pay.close);

  /** Work on a day: `use` gets a way to sign in, to make accounts, and to say someone pays. */
  async function on(day, use) {
    const app = await startApp(SERVER, {
      dataDir,
      env: {
        ADMIN_USER: 'admin', ADMIN_PASSWORD: PASSWORD, MODULES: '', PLANS: 'cronum-work', EARLY_ACCESS_PLAN: 'pro',
        BILLING_PROVIDER: PAY_ID, FAKEPAY_SECRET: PAY_SECRET, FAKEPAY_API_BASE: pay.url, TEST_NOW: day,
        NODE_OPTIONS: [process.env.NODE_OPTIONS, ...HOOKS.map((hook) => `--import=${hook}`)].filter(Boolean).join(' '),
        ...SALE_VARS,
      },
    });
    try {
      assert.equal(app.down, '', `${day}: ${app.down}\n${app.log}`);
      const signIn = async (username, password = `${username}-password-12`) => {
        const account = client(app.base, { cookieName: 'work_sid', headers: { Origin: app.base } });
        assert.equal((await account('POST', '/api/auth/login', { username, password })).status, 200, `${username} signs in`);
        return account;
      };
      const admin = await signIn('admin', PASSWORD);
      const idOf = async (username) => (await admin('GET', '/api/admin/users')).data.users.find((u) => u.username === username).id;
      const join = async (username) => {
        const made = await admin('POST', '/api/admin/users', { username, password: `${username}-password-12`, display_name: username });
        assert.equal(made.status, 201, JSON.stringify(made.data));
        return signIn(username);
      };
      const grant = async (username, ends) => {
        const given = await admin('POST', '/api/admin/grants', { subject_type: 'user', subject_id: await idOf(username), plan: 'pro', ...(ends ? { ends_at: ends } : {}) });
        assert.equal(given.status, 201, JSON.stringify(given.data));
      };
      const pays = async (username, product) => {
        const body = JSON.stringify([{
          id: `evt_${username}`, type: 'subscription', occurredAt: day, subject: { type: 'user', id: await idOf(username) }, customer: `ctm_${username}`,
          ref: `sub_${username}`, product, status: 'active', periodEnd: '2027-11-10T10:00:00Z',
        }]);
        const res = await fetch(`${app.base}/api/billing/webhook`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Suite-Signature': signPayload(PAY_SECRET, body, Date.parse(day)) }, body,
        });
        assert.equal(res.status, 200, await res.clone().text());
      };
      return await use({ admin, join, signIn, grant, pays });
    } finally {
      closeAll();
      await app.stop();
    }
  }

  // The last hour of the early access: the offer hasn't opened.
  const BEFORE = '2026-11-09T23:30:00Z';
  await on(BEFORE, async ({ join }) => {
    const ana = await join('ana');
    for (const name of ['gift', 'forever', 'founder', 'yearly', 'monthly', 'phone', 'off']) await join(name);
    assert.equal((await ana('GET', '/api/billing/products')).data.founder_until, null);
    assert.equal(await starts(ana, BEFORE), false, 'before the sale, to nobody');
    assert.equal((await ana('GET', '/api/auth/me')).data.user.prefs.founder_notice_at, null, 'and nothing noted');
  });

  // The offer open.
  const OPENED = '2026-11-10T00:30:00Z';
  await on(OPENED, async ({ admin, signIn, grant, pays }) => {
    await grant('gift', GRANT_ENDS);
    await grant('forever', null);
    await pays('founder', 'pro-yearly');
    await pays('yearly', 'pro-yearly');
    await pays('monthly', 'pro-monthly');

    const ana = await signIn('ana');
    const products = (await ana('GET', '/api/billing/products')).data;
    assert.deepEqual([products.on_sale, products.founder, products.founder_until], [true, true, '2026-12-01T00:00:00.000Z']);

    assert.equal(await starts(ana, OPENED), true, 'on Free: yes');
    const [dialog] = open();
    assert.equal(dialog.find('h2')[0].textContent, 'Founder price: Pro for €19 a year instead of €35');
    assert.equal(dialog.find('p')[0].textContent, 'Subscribe by November 30 and the founder’s price is yours for good: €19 every year, for as long as you stay subscribed.');
    const stamped = (await ana('GET', '/api/auth/me')).data.user.prefs.founder_notice_at;
    assert.ok(stamped?.startsWith('2026-11-10T00:3'), `the server’s date, for the account: ${stamped}`);

    // Buy: the same checkout as Settings › Plan, the founder's price chosen by the server.
    pay.requests.length = 0;
    const [, buy] = dialog.find('footer')[0].find('button');
    assert.equal(buy.textContent, 'Buy');
    buy.dispatch('click');
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal(followed.at(-1), 'https://pay.example/checkout');
    assert.ok(pay.requests.some((r) => r.path === '/checkouts'), 'through the provider');

    assert.equal(await starts(ana, OPENED), false, 'the next start, on any device: the account’s date says no');
    assert.equal(await starts(await signIn('gift'), OPENED), true, 'Pro by the grant until 31/12: yes');
    assert.equal(await starts(await signIn('forever'), OPENED), false, 'Pro with no end: no');
    assert.equal(await starts(await signIn('founder'), OPENED), false, 'paying the founder’s price: no');
    assert.equal(await starts(await signIn('monthly'), OPENED), false, 'paying monthly: no');
    assert.equal(await starts(admin, OPENED), false, 'without limits: no');

    const yearly = await signIn('yearly');
    assert.equal(await starts(yearly, OPENED), false, 'paying the regular price: no');
    assert.equal((await yearly('POST', '/api/billing/checkout', { product: 'pro-yearly' })).data.error, 'already_subscribed', 'what a buy from the offer would have met');

    // In the app for iPhone and Android: nothing, and nothing noted against the web.
    const phone = await signIn('phone');
    globalThis.window.CronumNative = { v: 1, platform: 'ios', version: '0.5.12', capabilities: ['push'] };
    assert.equal(await starts(phone, OPENED), false, 'inside the app: no');
    assert.equal(open().length, 0);
    delete globalThis.window.CronumNative;
    assert.equal((await phone('GET', '/api/auth/me')).data.user.prefs.founder_notice_at, null);
    assert.equal(await starts(phone, OPENED), true, 'the same account on the web: yes');
  });

  // Six days and twenty-three and a half hours later, then a week.
  const ALMOST = '2026-11-17T00:00:00Z';
  await on(ALMOST, async ({ signIn }) => {
    assert.equal(await starts(await signIn('ana'), ALMOST), false, 'less than a week: no');
    assert.equal((await (await signIn('ana'))('GET', '/api/auth/me')).data.user.prefs.founder_notice_at.startsWith('2026-11-10'), true);
  });
  const A_WEEK = '2026-11-17T01:00:00Z';
  await on(A_WEEK, async ({ signIn }) => {
    assert.equal(await starts(await signIn('ana'), A_WEEK), true, 'a week later: again');
    assert.equal(await starts(await signIn('ana'), A_WEEK), false, 'once');
  });

  // The offer over: not to anyone, however long it has been, not even who never saw it.
  const OVER = '2026-12-01T00:30:00Z';
  await on(OVER, async ({ signIn }) => {
    const off = await signIn('off');
    const products = (await off('GET', '/api/billing/products')).data;
    assert.deepEqual([products.on_sale, products.founder_until], [true, null]);
    assert.equal(await starts(off, OVER), false, 'never shown it: no');
    assert.equal(await starts(await signIn('ana'), OVER), false, 'shown it two weeks ago: no');
  });
  return undefined;
});
