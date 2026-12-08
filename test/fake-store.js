/**
 * STORE_BILLING=test-store for Work's server in the tests, registered before it starts as the
 * hosted Cronum Work registers RevenueCat: a module given to `node --import` (work.test.js).
 * suite-core's stand-in (server/suite/test/fake-store.js). Nothing here reaches a real store.
 */
import { registerStoreProvider } from '../server/suite/providers.js';
import { fakeStore, storeProvider } from '../server/suite/test/fake-store.js';

registerStoreProvider(storeProvider(fakeStore({ now: Date.now() })));
