/**
 * The page's theme, look and language reach every module's pieces. Each module's sheet is scoped
 * to its windows and to what its kit hangs on the body (`[data-module]`, `[data-owner]`: host
 * `?scope=work`), and reads them there (`:scope[data-theme="dark"]`), not on `<html>`. The kit
 * copies them when it marks a piece (suite-core mount.js markOwned); this keeps every window and
 * every marked piece up to date when the shell changes them on `<html>`.
 */
import { COPIED } from '../suite/mount.js';

/** `<html>`'s theme, look and language, on `node`. */
export function copyTo(node, html = document.documentElement) {
  for (const name of COPIED) {
    const value = html.getAttribute(name);
    if (value == null) node.removeAttribute(name);
    else node.setAttribute(name, value);
  }
  return node;
}

/** From now on, every change on `<html>` reaches the windows and the marked pieces. → stop */
export function watchOwners() {
  const html = document.documentElement;
  const all = () => document.querySelectorAll('.cw-win__body, [data-owner]').forEach((node) => copyTo(node, html));
  const observer = new MutationObserver(all);
  observer.observe(html, { attributes: true, attributeFilter: COPIED });
  all();
  return () => observer.disconnect();
}
