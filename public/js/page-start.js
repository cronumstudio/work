/**
 * How the host's own pages start (the calendar, the day, and the home that chooses the modules):
 * this device's language first (page-language.js speakFirst), who is signed in (/api/auth/me), and
 * then the person's own language (speakAs), never the browser's written over the choice. A page
 * that keeps what it showed (`copies`, page-copy.js) starts without a signal, or with the server in
 * trouble (a deploy's 5xx), for the person last signed in on this device; with nobody kept there,
 * it says it needs the signal and starts anew once it is back.
 */
import { el, clear } from '../suite/dom.js';
import { t } from '../suite/i18n.js';
import { api, SessionExpired, Offline } from '../suite/api.js';
import { signIn } from '../suite/signin.js';
import { blank } from '../suite/ui.js';
import { whenBack } from './page-copy.js';
import { speakFirst, speakAs } from './page-language.js';

/**
 * Who the page is for, signing in when nobody is: `app` names it on the sign-in screen, `retry` is
 * the catalog key of its button when it needs the signal. → the person, or null when the page
 * shows that it needs the signal instead.
 */
export async function startPage({ app, copies = null, retry = null }) {
  await speakFirst();
  let user = null;
  let offline = false;
  try {
    user = (await api.get('/api/auth/me')).user;
  } catch (err) {
    // No signal, or the server in trouble (a deploy's 5xx): what this device kept, as without one.
    if (copies && (err instanceof Offline || err?.status >= 500)) offline = true;
    else if (!(err instanceof SessionExpired)) throw err;
  }
  // Without a signal, the person last signed in here; nobody kept, nothing to show until it is back.
  if (offline) user = await copies.person();
  if (offline && !user) {
    needsSignal(t(retry));
    return null;
  }
  if (!user) user = await signIn({ app: { ...app, tagline: t('home.tagline') } });
  // With the server's word, kept for a start without a signal.
  if (!offline) copies?.keepPerson(user);
  await speakAs(user);
  return user;
}

/**
 * Without a signal and nobody kept on this device (its first start offline, or right after signing
 * out): that it needs the signal, and the page anew once it is back.
 */
function needsSignal(retry) {
  const again = () => window.location.reload();
  clear(document.body).append(el('main', { class: 'work-home' }, blank({
    iconName: 'wifi-off', title: t('kit.offline.title'), text: t('kit.offline.server'),
    action: { label: retry, onClick: again },
  })));
  whenBack(again);
}
