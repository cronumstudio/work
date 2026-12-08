/**
 * Cronum Work's server: suite-core's host (server/suite/host.js) with the
 * modules this install mounts (modules.js), each a whole app at its own path
 * on one database, one session and one sign-in. The modules' code runs on
 * Work's copy of suite-core (one-suite.mjs, registered first).
 */
import './one-suite.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHost } from './suite/host.js';
import product from './work.config.js';
import { chooseModules } from './modules.js';
import { APP_VERSION } from './version.js';
import { createAiInstruction, languageOf } from './ai-instruction.js';
import { sendJson } from './suite/http.js';
import { withShell } from './shell.js';
import { MCP_OPTIONS } from './mcp-options.js';
import { registerEarlyAccess } from './early-access.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = new URL('../', import.meta.url);
const { modules, errors } = chooseModules(process.env.MODULES, ROOT);
if (errors.length) {
  for (const error of errors) console.error(`[work] ${error}`);
  process.exit(1);
}

// The instruction for an assistant, for all of Work or the modules asked for, that cronumstudio.com/work/,
// Settings › Your AI and the first start show (ai-instruction.js): public, the same for everyone, and read
// from that site.
const instruction = await createAiInstruction({ root: ROOT, modules, tools: () => host.root.mcp?.tools });

// The one-document shell is the app's start, at / and at /w/ (shell.js).
const host = await createHost(withShell({
  config: product,
  modules,
  // Its icon now; the page that chooses the modules later.
  publicDir: path.resolve(HERE, '..', 'public'),
  // By day, what has a date in every module (public/calendar/): GET /api/calendar and the rail's button.
  calendar: '/calendar/',
  // And the same as a subscription link for Google Calendar, Outlook or Apple Calendar, each
  // person's, made in Settings: GET /api/calendar/feed/<token>.ics, on Pro (calendar.feed).
  calendarFeed: true,
  // The daily summary (public/today/): what to do today in every module and what was done, GET
  // /api/day, the morning and evening notices that open it and Settings › Daily summary. Work's
  // shell opens it in a window of its own (shell/places.js DAY_PAGE).
  day: '/today/',
  // Croc is a button on the rail, not a module among the others: Settings › Modules turns it on
  // and off next to the calendar and the daily summary, out of the order, never installed alone (suite-core 0.268.0).
  doors: ['croc'],
  // Each module's line under its switch in Settings › Modules: home.modules.<mount> in Work's catalog.
  moduleHints: 'home.modules.',
  // Settings › Your AI: each agent's steps and this prompt for the modules ticked (suite-core 0.124.0).
  aiInstruction: '/api/ai-instruction',
  // Settings › Sample data: with one button, an example in every module someone uses, to try Work
  // or record it without typing anything in, chosen between two stories: Café Alba (a café opening
  // in five weeks) and Ritmo (an app shipping its 1.0 in a month), named by `samples.<id>.title`
  // and `.hint` in Work's catalog. Another button takes all of it away (suite-core 0.322.0
  // sample-data.js, each module's `sampleData`). The host's own code reaches it as
  // `host.suite.sampleData`.
  sampleData: { examples: ['cafe', 'app'], words: 'samples.' },
  // One service worker for Work and every module, at /sw.js: one copy, one notice of a new version
  // for the whole app, and every notice shown as Cronum Work's, opening its module (suite-core 0.103.0).
  // Its badge, only the glyph: Android's status bar shows it (a generic icon without one).
  worker: { icon: '/icons/icon-192.png', badge: '/icons/badge-96.png' },
  version: APP_VERSION,
  // The connector: the plan decides the list, the tools used now and then on demand, every change noted (mcp-options.js).
  mcpOptions: MCP_OPTIONS,
  // Everyone starts on the light theme, brighter than a phone's dark mode; Settings › Language and
  // theme changes it, to the system's too.
  hooks: { extraColumns: () => ({ theme: 'light' }) },
  routes: (api) => {
    api.get('/api/ai-instruction', (ctx) => sendJson(ctx.res, 200, instruction.build(languageOf(ctx.query.get('lang')), ctx.query.get('modules')), {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300',
    }));
    // The early access for cronumstudio.com: its beta banner and the date in it (early-access.js).
    registerEarlyAccess({ api });
  },
  // Hot reload watches the host and every module.
  watchRoot: path.resolve(HERE, '..'),
}));
await host.listen();
