/**
 * The old split view's address, /split/ (a bookmark, a link kept from then): it opens Cronum
 * Work's shell with the sections that view showed last on this device (split-layout.js), after
 * signing in when it has to.
 */
import { el, clear } from '../suite/dom.js';
import { t, loadLanguage } from '../suite/i18n.js';
import { api, SessionExpired } from '../suite/api.js';
import { signIn } from '../suite/signin.js';
import { shellAddress } from './split-layout.js';

const APP = { id: 'work', name: 'Cronum Work', icon: '/icons/favicon.svg?v=2' };
/** What the view kept on this device: { layout, panes: [mount × 4] }. */
const KEY = 'work.split';

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch { return {}; }
};

async function start() {
  await loadLanguage('auto');
  let user = null;
  try {
    user = (await api.get('/api/auth/me')).user;
  } catch (err) {
    if (!(err instanceof SessionExpired)) throw err;
  }
  if (!user) await signIn({ app: { ...APP, tagline: t('home.tagline') } });

  // The modules in use: a section that showed one no longer used is left out.
  const res = await fetch('/api/modules', { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { modules = [] } = await res.json();
  window.location.replace(shellAddress(read(), modules.filter((m) => m.active).map((m) => m.mount)));
}

start().catch(() => {
  clear(document.body).append(el('main', { class: 'work-home' }, el('p', { class: 'kit-error', text: t('errors.generic') })));
});
