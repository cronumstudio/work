/**
 * BILLING_PROVIDER=fakepay for Work's server in the tests, registered before it starts as the
 * hosted Cronum Work registers its own provider: a module given to `node --import` (NODE_OPTIONS,
 * work.test.js `withFakePay`). suite-core's stand-in (server/suite/test/fake-provider.js), with two
 * things of a provider that sells Work:
 *   - the ids it sells Work's products by, kept with the provider as the hosted one keeps them
 *     (providers.js `catalog`): work.config.js lists none;
 *   - a checkout that asks the stand-in's API, POST /checkouts { subject, customer, product, price,
 *     app } → { data: { url } }, so a test reads what Work told the provider.
 * Its signed events and its cancellations are the stand-in's own.
 */
import { HttpError } from '../server/suite/http.js';
import { registerBillingProvider } from '../server/suite/providers.js';
import { fakeBilling } from '../server/suite/test/fake-provider.js';

/** The stand-in's ids of Work's products (made up: nothing sells by them). */
export const PRICES = Object.freeze({
  'pro-monthly': { price: 'price_test_work_monthly' },
  'pro-yearly': { price: 'price_test_work_yearly', founderPrice: 'price_test_work_yearly_founder' },
});

registerBillingProvider({
  ...fakeBilling,
  catalog: (appId) => (appId === 'work' ? { products: PRICES } : null),
  create(install, options) {
    const base = String(install.apiBase).replace(/\/+$/, '');
    return {
      ...fakeBilling.create(install, options),
      async checkoutUrl({ subject, customer, product, price, app = null }) {
        const res = await fetch(`${base}/checkouts`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject: `${subject.type}:${subject.id}`, customer, product, price, app }),
        }).catch(() => null);
        const url = res?.ok ? (await res.json().catch(() => null))?.data?.url : null;
        if (!url) throw new HttpError(502, 'billing_provider_error');
        return url;
      },
    };
  },
});
