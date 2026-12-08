/**
 * A stand-in for the hosted Cronum Work's cloud/register.js, which
 * production loads before the app starts:
 *
 *   NODE_OPTIONS="--import /app/server/cloud/register.js" BILLING_PROVIDER=paddle node server/index.js
 *
 * It registers a web payment provider named `paddle` into suite-core's providers.js the way that
 * one does (an id, `honors`, `priceId` and a `catalog` with Work's prices; `create` the adapter
 * billing.js describes), so a suite-core that stops taking it, or a Work that stops starting with
 * it, is seen by the tests (work.test.js) and by the image's check (image.yml), not by the next
 * deploy. Nothing here is Paddle's: no API, no real ids, a secret made at run time, and nothing
 * sold through it ever reaches anyone.
 *
 * It runs from two places: here (`../../server/suite/`, in the tests) and copied into the image at
 * /app/server/cloud/register.js, where suite-core is `../suite/` as for the real one. Either way it
 * registers into the very providers.js the app reads. It imports nothing of suite-core's tests,
 * which the image leaves out.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';

const suite = fs.existsSync(new URL('../suite/providers.js', import.meta.url)) ? '../suite/' : '../../server/suite/';
const { registerBillingProvider } = await import(new URL(`${suite}providers.js`, import.meta.url).href);
const { signedProvider } = await import(new URL(`${suite}billing.js`, import.meta.url).href);

/** Made-up price ids of the shape Paddle's have (pri_ and 26 letters or digits): nothing sells by them. */
const price = (name) => `pri_${name.padEnd(26, '0')}`;
const SECRET = crypto.randomBytes(24).toString('hex');

registerBillingProvider({
  id: 'paddle',
  name: 'Paddle (stand-in)',
  fromEnv: () => ({ provider: 'paddle' }),
  priceId: { pattern: /^pri_[a-z0-9]{26}$/, name: 'a Paddle price id (pri_…)' },
  honors: ['app', 'strictPrices'],
  catalog: (appId) => (appId === 'work' ? {
    products: {
      'pro-monthly': { price: price('testworkmonthly') },
      'pro-yearly': { price: price('testworkyearly'), founderPrice: price('testworkyearlyfounder') },
    },
  } : null),
  create: () => ({ ...signedProvider({ id: 'paddle', secret: SECRET }), needsPrice: true }),
});
