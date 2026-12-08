/**
 * Cronum Work's home, at `/?modules` (`/` itself is the shell): whoever arrives
 * signs in once for every module, and then
 * - the first time, or from the rail's top (`/?modules`), chooses what to use;
 *   the first time, then, whether they use an AI agent: its steps to add
 *   Work's connector and the prompt for the modules chosen, or Skip. Nothing
 *   is asked of them there: where an account came from is its link's and the
 *   site before it (suite-core origins.js), not a question;
 * - otherwise goes straight on to the shell, every module they use in a window.
 *
 * The first time is four steps to follow, and choosing the modules is the first
 * (the page says so, home-tour.js `trail`). The other three are the tour's cards
 * (home-tour.js), just before the AI agent: connect your assistant, empty your
 * head into Work, then ask it. `/?tour` shows them again, and the page that
 * chooses the modules links it.
 *
 * The modules and the choice are the host's (suite-core host.js): GET
 * /api/modules and PUT /api/me/modules.
 */
import { el, clear } from '../suite/dom.js';
import { t } from '../suite/i18n.js';
import { startPage } from './page-start.js';
import { tour, trail } from './home-tour.js';
import { api, errorMessage } from '../suite/api.js';
import { toast, signature } from '../suite/ui.js';
import { registerWorker } from '../suite/worker.js';
import { icon } from '../suite/icons.js';
import { agentChips, agentSteps, aiPrompt } from '../suite/agents.js';

const APP = { id: 'work', name: 'Cronum Work', icon: '/icons/favicon.svg?v=2' };

/** Where the app opens once the modules are chosen: Cronum Work's one-document shell. */
const SHELL = '/';

/** Whether someone uses any of these modules: then the shell has windows to open. */
const inUse = (modules) => modules.some((m) => m.active);

/**
 * Where to go at once, before asking the server anything: the shell, when the host's last answer
 * kept on this device (suite-core base.js, `host.modules`) says the modules were chosen. The shell
 * then asks for itself, and signs in when it has to. Null when this device kept nothing: then the
 * home asks, as before.
 */
function rememberedPath() {
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem('host.modules') || 'null'); } catch { return null; }
  return kept?.chosen && Array.isArray(kept.modules) ? SHELL : null;
}

async function modules() {
  const res = await fetch('/api/modules', { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** "Which do you want to use?": a card per module, at least one, then on to the first. */
function choose({ modules: list, chosen, host }) {
  // Chosen before: what they use. The first time, the first module, as the design shows.
  const picked = new Set(list.filter((m, i) => (chosen ? m.active : i === 0)).map((m) => m.mount));
  const cta = el('button', { type: 'button', class: 'kit-btn kit-btn--primary kit-btn--block work-home__go' });
  const cards = el('div', { class: 'work-home__modules', role: 'group', 'aria-label': t('home.title') });

  const paint = () => {
    for (const card of cards.children) card.setAttribute('aria-pressed', String(picked.has(card.dataset.mount)));
    cta.disabled = picked.size === 0;
    cta.textContent = picked.size ? t('home.continue', { n: picked.size }) : t('home.none');
  };
  for (const m of list) {
    cards.append(el('button', {
      type: 'button', class: 'work-home__module', 'data-mount': m.mount, style: m.color ? `--module: ${m.color}` : null,
      onClick: () => {
        if (picked.has(m.mount)) picked.delete(m.mount);
        else picked.add(m.mount);
        paint();
      },
    },
    el('img', { src: m.icon, alt: '', width: 44, height: 44 }),
    el('span', { class: 'work-home__text' },
      el('strong', { text: m.name }),
      el('small', { text: t(`home.modules.${m.mount}`) })),
    el('span', { class: 'work-home__check', 'aria-hidden': 'true' })));
  }
  cta.addEventListener('click', async () => {
    cta.disabled = true;
    try {
      const answer = await api.put('/api/me/modules', { active: list.filter((m) => picked.has(m.mount)).map((m) => m.mount) });
      // The first time, the AI agent before the shell (connect below), where Work has its prompt.
      const enter = () => {
        if (!chosen && host?.aiInstruction) connect({ host, modules: answer.modules });
        else if (inUse(answer.modules)) window.location.assign(SHELL);
      };
      // Before it, the first time too, the tour: the steps that follow this one, a card each (home-tour.js).
      const onward = () => {
        if (!chosen && inUse(answer.modules)) tour({ modules: answer.modules, brand: APP, brandRow: brand, more: Boolean(host?.aiInstruction), onward: enter });
        else enter();
      };
      onward();
    } catch (err) {
      toast(errorMessage(err), { error: true });
      paint();
    }
  });
  paint();

  document.body.append(el('main', { class: 'work-home work-home--choose' },
    brand(),
    // The first time, this is the first of the steps to follow.
    chosen ? null : trail(1),
    el('div', { class: 'work-home__intro' },
      el('h1', { text: t('home.title') }),
      el('p', { text: t('home.hint') })),
    cards,
    // The button alone stays in sight on a phone, where the modules go below the fold (home.css); what is said
    // under it follows the page.
    el('div', { class: 'work-home__end' }, cta),
    el('div', { class: 'work-home__after' }, el('p', { class: 'kit-hint', text: t('home.footnote') }),
      // Whoever comes back here from Settings can see the tour again.
      chosen ? el('a', { class: 'kit-btn kit-btn--quiet kit-btn--block', href: '/?tour', text: t('home.tour.again') }) : null),
    signature()));
}

const brand = () => el('div', { class: 'work-home__brand' },
  el('img', { src: APP.icon, alt: '', width: 32, height: 32 }), el('span', { text: APP.name }));

/**
 * The first start, once the modules are chosen and the tour seen (its last card leads here): which
 * AI agent to connect, a chip for each (or Skip); the agent's steps to add Work's connector; and
 * the prompt for the modules chosen, with Copy (suite-core agents.js, as in Settings › Your AI).
 * Each step is a page of the history: going back on a phone goes back a step. Then on to the shell.
 */
function connect({ host, modules: list }) {
  const endpoint = `${window.location.origin}/mcp`;
  const app = host.name || APP.name;
  const used = list.filter((m) => m.active);
  const main = el('main', { class: 'work-home work-home--ai' });
  const go = () => window.location.assign(SHELL);
  const where = `${t('kit.settings.title')} › ${t('kit.ai.title')}`;
  const skip = () => el('button', { type: 'button', class: 'kit-btn kit-btn--quiet kit-btn--block', text: t('home.ai.skip'), onClick: go });
  const back = () => el('button', { type: 'button', class: 'kit-btn kit-btn--quiet kit-btn--small work-home__back', onClick: () => window.history.back() },
    icon('back'), el('span', { text: t('kit.back') }));
  const intro = (title, text) => el('div', { class: 'work-home__intro' }, el('h1', { text: title }), text ? el('p', { text }) : null);

  const pages = {
    ask: () => [
      intro(t('home.ai.title'), t('home.ai.hint')),
      agentChips({ onPick: (agent) => show({ step: 'steps', agent: agent.id, name: agent.name }), label: t('home.ai.title') }),
      el('div', { class: 'work-home__end' }, skip(), el('p', { class: 'kit-hint', text: t('home.ai.later', { where }) })),
    ],
    steps: ({ agent, name }) => [
      back(),
      intro(t('kit.ai.agentTitle', { agent: name })),
      agentSteps(agent, { endpoint, app, last: t('kit.agents.lastStep', { agent: name, app }) }),
      el('div', { class: 'work-home__end' },
        el('button', { type: 'button', class: 'kit-btn kit-btn--primary kit-btn--block work-home__go', text: t('home.ai.toPrompt'),
          onClick: () => show({ step: 'prompt', agent, name }) }),
        skip()),
    ],
    prompt: ({ name }) => [
      back(),
      intro(t('home.ai.promptTitle', { agent: name }), t('home.ai.promptHint', { agent: name, app })),
      aiPrompt({ path: host.aiInstruction, modules: used, choose: false }),
      el('div', { class: 'work-home__end' },
        el('button', { type: 'button', class: 'kit-btn kit-btn--primary kit-btn--block work-home__go', text: t('home.ai.done', { app }), onClick: go })),
    ],
  };
  const paint = (state) => {
    clear(main).append(brand(), ...(pages[state?.step] || pages.ask)(state || {}), signature());
    window.scrollTo?.(0, 0);
  };
  function show(state) {
    window.history.pushState(state, '');
    paint(state);
  }
  window.addEventListener('popstate', (ev) => paint(ev.state));
  window.history.replaceState({ step: 'ask' }, '');
  clear(document.body).append(main);
  paint({ step: 'ask' });
}

async function start() {
  // Opened from the home screen, there is no page it came from: an iPhone that kept the address
  // it was added at (`/?modules`) instead of the manifest's start opens the shell all the same.
  const launched = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const query = new URLSearchParams(window.location.search);
  const asked = query.has('modules') && !(launched && !document.referrer);
  // The tour again (`/?tour`, home-tour.js), for whoever already chose their modules.
  const again = query.has('tour') && !(launched && !document.referrer);
  // The shell at once: no language, session and modules asked first, one page less.
  const known = asked ? null : rememberedPath();
  if (known && !again) {
    window.location.replace(known);
    return;
  }
  // This device's language, who it is (signing in when nobody is), then theirs (page-start.js).
  await startPage({ app: APP });

  const answer = await modules();
  if (again && answer.chosen && inUse(answer.modules)) {
    tour({ modules: answer.modules, brand: APP, brandRow: brand, onward: () => window.location.assign(SHELL) });
    return;
  }
  if (answer.chosen && !asked && inUse(answer.modules)) {
    window.location.replace(SHELL);
    return;
  }
  choose(answer);
}

// Cronum Work's one service worker, at / (suite-core host.js `worker`): from the home on, every module is kept.
if ('serviceWorker' in navigator) registerWorker();

start().catch(() => {
  clear(document.body).append(el('main', { class: 'work-home' }, el('p', { class: 'kit-error', text: t('errors.generic') })));
});
