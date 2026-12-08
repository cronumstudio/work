/**
 * Where the old split view's address (/split/, split.js) opens Cronum Work's shell: the sections
 * that view showed last on this device, as the shell's address. Plain data, tested from node.
 */

/** One module alone, two or three side by side, four in a grid. */
const LAYOUTS = Object.freeze([1, 2, 3, 4]);

/** The view the device kept, else two side by side: one alone was a module's own page. */
function layoutOf(kept) {
  const n = Number(kept);
  return LAYOUTS.includes(n) && n > 1 ? n : 2;
}

/**
 * Where the shell (`/`) opens what the split view showed last (`work.split`, `{ layout,
 * panes }`): its sections in sight, the modules in use only, each once (`/?w=notes|tasks`).
 */
export function shellAddress(saved, active = []) {
  const shown = (Array.isArray(saved?.panes) ? saved.panes : []).slice(0, layoutOf(saved?.layout))
    .filter((m, i, all) => active.includes(m) && all.indexOf(m) === i);
  return shown.length ? `/?w=${shown.join('|')}` : '/';
}
