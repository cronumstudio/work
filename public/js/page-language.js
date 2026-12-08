/**
 * The language of the host's own pages (the calendar, the day, the home that chooses the modules):
 * in a window of Work's shell, the shell's, one for the whole page; on their own, this device's
 * choice before anyone is known, then the person's own (`prefs.lang`, chosen in Settings on any
 * device), as the modules do. They loaded the browser's language (`'auto'`) and wrote it over the
 * choice kept on this device, which the shell then started in on the next load.
 */
import { loadLanguage, savedLanguage, currentLanguage } from '../suite/i18n.js';
import { workRegistry } from '../suite/mount.js';

/** The shell's language when it frames this page, or null. */
export function shellLanguage(win = window) {
  try {
    return win.parent && win.parent !== win ? workRegistry(win.parent.document)?.language?.current?.() || null : null;
  } catch {
    return null;
  }
}

/** Before anyone is known: the shell's, else this device's choice, kept as it was. → the language in use. */
export function speakFirst() {
  return loadLanguage(shellLanguage() ?? savedLanguage(), { remember: false });
}

/** Once the person is known: their own language, unless the shell gives the page's. → the language in use. */
export async function speakAs(user) {
  if (shellLanguage()) return currentLanguage();
  const lang = user?.prefs?.lang;
  if (typeof lang !== 'string' || !lang || lang === 'auto' || lang === currentLanguage()) return currentLanguage();
  return loadLanguage(lang);
}
