/**
 * Cronum Work's one-document shell (shell/, CLAUDE.md «One-document shell»): every module in a
 * window of one page, mounted with its own code: the app's start at /, and at /w/. The host serves
 * the shell's files (`pages`, the root's too), each module's sheet scoped to its windows
 * (`scopedSheets`, `?scope=work`) and one live channel for all of them (`liveAll`,
 * `/api/events?all`), suite-core 0.154.0.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SHELL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'shell');
/** The shell's own path; it is the app's start at `/` too (`root`, below). */
export const SHELL_AT = '/w/';

/**
 * The host's options with the shell's.
 * @param {object} options  createHost()'s
 */
export function withShell(options) {
  return {
    ...options,
    // The app's start: `/` opens the shell (the installed app too, its start_url), but for
    // `/?modules`, the host's home that chooses the modules, as Settings links it, and `/?tour`,
    // the same home showing the first start's tour again (public/js/home-tour.js).
    pages: [...(options.pages || []), { at: SHELL_AT, dir: SHELL_DIR, root: { except: ['modules', 'tour'] } }],
    scopedSheets: true,
    liveAll: true,
    // The modules' pages may be framed by the host's own: a window opens one in a frame when it
    // can't mount it (suite-core 0.220.0).
    framedModules: true,
  };
}
