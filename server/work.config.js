/**
 * Cronum Work as a product: the host every module runs in. Its id names the
 * database (work.db) and the session cookie (work_sid); its name, colour and
 * icon dress the sign-in, the AI consent screen and /admin. What each module
 * is comes from its own suite.config.js; where and how a copy runs comes from
 * the environment (.env.example). Checked on start.
 */
import { COMMON_FEATURES, pick } from './suite/plans.js';

/** A page of the website's legal section in each of Work's languages (English is at the root). */
const legal = (page) => Object.fromEntries(['en', 'es', 'fr', 'de', 'it']
  .map((lang) => [lang, `https://cronumstudio.com/${lang === 'en' ? '' : `${lang}/`}${page}/`]));

export default {
  app: {
    id: 'work',
    name: 'Cronum Work',
    color: '#2438B8',                  // ultramarine: Work's own; inside a module, the module's
    icon: '/icons/favicon.svg?v=2',    // the W crowned by the yolk dot
    // How its emails look (suite-core mail-layout.js): the icon is the PNG of the home screen (mail
    // clients show no SVG), the button and links turn the lighter blue in dark mode, Cronum Studio
    // signs, and an invitation says what Work is to whoever doesn't know it yet.
    mail: {
      icon: '/icons/apple-touch-180.png',
      colorOnDark: '#8C9BFF',
      signature: 'by Cronum Studio',
      about: {
        en: 'To move your projects forward, at work or at home: alone, as a team or with family.',
        es: 'Para avanzar en tus proyectos, del trabajo o de casa: solo, en equipo o en familia.',
        fr: 'Pour faire avancer vos projets, au travail ou à la maison : seul, en équipe ou en famille.',
        de: 'Um deine Projekte voranzubringen, bei der Arbeit oder zu Hause: allein, im Team oder mit der Familie.',
        it: 'Per far avanzare i tuoi progetti, di lavoro o di casa: da solo, in team o in famiglia.',
      },
    },
    port: 3463,
    languages: ['en', 'es', 'fr', 'de', 'it'],
  },

  // What is one for every module: billing (Work's Pro, offered in Tasks and
  // Next), push (every module that sends one: Tasks, Projects, Notes and Next), the live channel. Uploads and the live
  // channel are also each module's own; organizations come later. Devices: the app for iPhone
  // and Android.
  // notices: /admin › Notifications, the admin's notices of new accounts and payments (suite-core 0.296.0).
  // origins: where each account came from (the tag of the link it followed, the site before, how
  // it was made) and each payment with its account's origin, for /admin (suite-core origins.js).
  // Nothing is kept on anyone's device for it: both ride in the links' address and in the sign-in.
  // adminMcp: the administrator's connector at /admin/mcp, apart from the one /mcp (suite-core 0.321.0
  // admin-mcp.js): what /admin does with accounts, plans, affiliates and test accounts, from an
  // assistant that only an administrator may connect. Test accounts take ADMIN_MCP_TEST_EMAILS.
  modules: { organizations: false, billing: true, live: true, push: true, devices: true, notices: true, adminMcp: true, origins: true, metrics: true },

  // How the phone app connects (suite-core devices.js, 0.105.0): it opens the system browser on
  // /devices/connect (connectPage), the person says yes, and the app gets a device token
  // (workdev_…) for its own address. With that token the app opens Work in its web view with an
  // ordinary session (webSessions), which ends with the device. No route of the modules takes the
  // token itself.
  devices: {
    prefix: 'workdev_',
    redirectUris: ['com.cronumstudio.work:/auth'],
    connectPage: true,
    webSessions: true,
  },

  // Notices on the phone app (suite-core native-push.js, 0.107.0): the same sends the modules make
  // for Web Push also go straight to Apple (APNs) and Google (FCM) for every phone that registered
  // its token with its device token (POST /api/devices/push). apnsTopic is the app's bundle id;
  // androidChannel, the Android notification channel the app creates. The credentials come from
  // the environment (.env.example): APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY (optional
  // APNS_TOPIC, over apnsTopic) for iPhones, FCM_SERVICE_ACCOUNT for Android. Without them Work
  // only warns at the start and leaves that platform off; the phones' tokens are kept for when it
  // works. Web Push is untouched.
  push: { native: true, apnsTopic: 'com.cronumstudio.work', androidChannel: 'default' },

  // A link to Work in a mail opens the app on the phone where it is installed, at that page, with
  // its session, instead of the browser (suite-core app-links.js):
  // /.well-known/apple-app-site-association and /.well-known/assetlinks.json. The
  // shell and the modules' pages (`/?open=…` and `/?w=…` are `/`); the APIs, sign-in, OAuth, the
  // MCP, /admin, the phone's connect pages and a checkout's way back stay in the browser (the
  // suite's own exclusions). The app's ids are the phone app's own configuration; Android's paths are its
  // intent filters. The Team ID (APPLE_TEAM_ID, else APNS_TEAM_ID) and the SHA-256 of Play's
  // app-signing certificate (ANDROID_CERT_SHA256) come from the environment (.env.example):
  // without them that phone's file isn't served and Work says so at the start.
  appLinks: {
    paths: ['/', '/w/*', '/tasks/*', '/notes/*', '/projects/*', '/next/*'],
    apple: { bundleId: 'com.cronumstudio.work' },
    android: { package: 'com.cronumstudio.work' },
  },

  // The WorkOS users are Cronum's shared login: other Cronum apps sign in with them too,
  // each noting itself on the user (sharedIdentity, suite-core 0.211.0). Someone
  // deleting their account here takes their WorkOS user with it when no other app has noted them;
  // someone who uses another is asked, with the box unticked, and the admin's deletion keeps the
  // login unless ticked. Their Cronum Work Pro subscription is Work's alone (Work is what bills),
  // so it ends with the account (endSubscriptions, suite-core 0.128.0): it stops renewing when they
  // ask, renews again if they come back within the days, and is cancelled at Paddle when the
  // account goes. Without it Paddle went on charging someone who no longer had an account, nor
  // anywhere to cancel. The admin here may set someone's password and take their second step off
  // at WorkOS (adminIdentity, suite-core 0.146.0), giving their own password again: Work owns the
  // identities, the apps on their own don't offer it.
  accounts: { minPasswordLength: 10, endSubscriptions: true, adminIdentity: true, sharedIdentity: true },

  // The plans are the install's (PLANS=cronum-work): one plan for every module, each module
  // reading the features it declares. What is the host's own is its one MCP: the calls from
  // assistants count once for the whole app, by the week from Monday (100 on Free, 2,000 on Pro;
  // by the day until 0.46.0, which keeps the days already counted). Without PLANS, one free plan,
  // unlimited. The calendar's link for Google Calendar, Outlook or Apple Calendar is the host's too:
  // Pro's (calendar.feed, suite-core 0.262.0).
  features: pick(COMMON_FEATURES, ['mcp.calls_per_week', 'calendar.feed']),
  plans: { free: { name: 'Free' } },
  defaultPlan: 'free',

  // What can be bought: Cronum Work Pro, one subscription for every module. Work is what bills:
  // the apps never bill on their own. Through the payment provider the install names
  // (BILLING_PROVIDER), with one notification destination at BASE_URL/api/billing/webhook. The
  // ids each product is sold by are the provider's: the hosted Cronum Work's provider brings them
  // itself (suite-core providers.js `catalog`), so nothing of it is here; another provider gives
  // `price` (and `founderPrice`) here. Nothing is sold until an install sets BILLING_PROVIDER,
  // and then only with a plan "pro" in its PLANS. The founder's price is chosen by the server
  // (EARLY_ACCESS_UNTIL, until FOUNDER_OFFER_UNTIL). `amount` and `founderAmount` are what the
  // provider charges, VAT included, for Settings › Plan to show beside each one: only shown,
  // never charged from here, so they change together with the provider's prices.
  products: {
    'pro-monthly': { plan: 'pro', kind: 'subscription', amount: 3.9, currency: 'EUR' },
    'pro-yearly': { plan: 'pro', kind: 'subscription', amount: 35, founderAmount: 19, currency: 'EUR' },
  },

  // The hosted Cronum Work's provider account also sells other products, and every
  // event goes to every notification destination, so the destination hears of sales that aren't
  // Work's (suite-core billing.js). An event for a product not in `products` is another
  // product's, and so is one whose checkout named another app: no customer is linked, nothing is
  // granted and nothing is kept of who paid. `app` goes into every checkout; a sale made before
  // checkouts said it has none and is judged by its product. strictPrices: the product comes only
  // from the products' prices, never from what the checkout named, which another product's may
  // name the same ("pro-monthly"); every price a subscription renews on stays listed, with the
  // provider. Only the host's config is read here: the modules' own `billing` settings count only
  // when they run on their own. forgetOnRemove: an account that goes takes with it what Work kept
  // of what it paid (its customer link, its subscriptions, its grants), after its subscription has
  // ended at the provider (`accounts.endSubscriptions`, suite-core 0.274.0 for the admin's
  // deletion). Without it those rows stayed for good. Nothing is asked of
  // Paddle: its own records are Paddle's.
  billing: {
    ignoreUnknownProducts: true,
    app: 'work',
    strictPrices: true,
    forgetOnRemove: true,
  },

  // Affiliates and creators (suite-core affiliates.js). One program, two kinds of code. A referral code is every account's own
  // (WORK7KQ2): the buyer gets a flat amount off their first payment and whoever brought them
  // gets a month of Pro, capped per year (`referral`, below). A creator's code is
  // made in /admin › Affiliates (MARIA20): a percentage off the first year of the yearly plan only,
  // and a cash reward to the creator for each one paid (`creator`, below). Everything counts 30 days
  // after the payment, when a refund can no longer take it back. Off until `enabled` is set: Admin can make creators'
  // campaigns before, and a creator's code typed at Paddle's checkout earns already. The code of a
  // link travels in the cw_ref cookie of .cronumstudio.com, for the visit only (the website sets it
  // too, and lists it in its cookie policy).
  affiliates: {
    enabled: false,
    confirmDays: 30,
    cookieDomain: '.cronumstudio.com',
    pressKitUrl: 'https://cronumstudio.com/press',
    referral: {
      offer: { type: 'flat', amount: 390, currency: 'EUR' },
      products: ['pro-monthly', 'pro-yearly'],
      yearlyCap: 12,
    },
    creator: {
      offer: { type: 'percent', percent: 20 },
      products: ['pro-yearly'],
      reward: { cash: 1000, currency: 'EUR' },
      payoutMinimum: 3000,
    },
    // Invitations with Pro before anyone has an account (suite-core creator-invitations.js): /admin ›
    // Affiliates › "New invitation" gives a link to send in person, for a creator (their code too) or
    // for Pro alone, for one person or, naming nobody, for many. The account, its Pro and the code are
    // made only when someone enters by it, with a password or the account they have. Thirty
    // days to use it; then the invitation goes, and only a hash of its email is kept. Pro for 12
    // months unless the admin says otherwise; a creator's offer and reward are `creator`'s.
    // `google`: its "or sign in with Google" button only where the identity provider has Google
    // turned on; the hosted Cronum Work's sign-in doesn't, and the button led to an error page.
    invitations: {
      days: 30,
      proMonths: 12,
      google: false,
      terms: legal('terms'),
      privacy: legal('privacy'),
    },
  },

  // What the app on a phone sells in the App Store and Google Play: Pro at the web's prices, set in
  // each store. Nothing is sold until an install sets STORE_BILLING (the hosted
  // Cronum Work's is revenuecat, registered from outside the repository). A store has no founder's
  // price: the founder's is a product of its own, sold in place of the yearly one to
  // whoever the web gives that price to, and whoever bought it keeps it.
  stores: {
    devices: true,
    products: {
      // `amount`: what each store charges in euros, as set there. A store's purchase arrives without
      // an amount, so /admin's figures by origin use this one, marked as an estimate (suite-core
      // origins.js): they change together with the stores' prices. Never charged from here.
      'store-pro-monthly': {
        plan: 'pro', kind: 'subscription', amount: 3.9, currency: 'EUR',
        appStore: 'com.cronumstudio.work.pro.monthly', playStore: 'work_pro:monthly',
      },
      'store-pro-yearly': {
        plan: 'pro', kind: 'subscription', amount: 35, currency: 'EUR',
        appStore: 'com.cronumstudio.work.pro.yearly', playStore: 'work_pro:yearly',
      },
      'store-pro-founder': {
        plan: 'pro', kind: 'subscription', founderOf: 'store-pro-yearly', amount: 19, currency: 'EUR',
        appStore: 'com.cronumstudio.work.pro.founder', playStore: 'work_pro:founder',
      },
    },
  },

  // Behind Cloudflare and the deployment's reverse proxy: the address is CF-Connecting-IP.
  trustProxy: 'cloudflare',
};
