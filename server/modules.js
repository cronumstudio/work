/**
 * Which modules this install of Cronum Work mounts, and where.
 *
 * Every app of Work is a submodule under modules/<name>, and <name> is also
 * its path (/tasks/, /notes/…). MODULES picks some of them, in that order
 * (`MODULES=tasks,notes`), and a name that isn't one, or one that isn't checked
 * out, stops the start. Without it, every module that is there, in the order
 * people are offered them; in production (NODE_ENV=production) one of the four
 * apps missing stops the start too: an install that quietly lost a module would
 * leave its people without their data. An install that wants fewer says so in
 * MODULES. In development, what is checked out mounts.
 *
 * Croc is the one that is private and not open source: its repository isn't public, and a copy
 * of Work without its folder simply doesn't have it (without MODULES, only what is there mounts,
 * in production too).
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The modules Work knows, in the order they are offered. */
export const KNOWN = Object.freeze(['tasks', 'notes', 'projects', 'next', 'croc']);
/** Those a copy of Work may not have (private, outside its licence): missing, never an error. */
export const OPTIONAL = Object.freeze(['croc']);

const entryOf = (root, name) => new URL(`modules/${name}/server/module.js`, root);

/**
 * @param {string} [wanted]  MODULES from the environment
 * @param {URL} root         Work's folder
 * @param {object} [options]
 * @param {boolean} [options.production]  whether this is production (NODE_ENV): without MODULES, every app must be there
 * @returns {{ modules: Array<{ mount: string, entry: URL }>, errors: string[] }}
 */
export function chooseModules(wanted, root, { production = process.env.NODE_ENV === 'production' } = {}) {
  const there = (name) => fs.existsSync(fileURLToPath(entryOf(root, name)));
  const errors = [];
  const names = String(wanted || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  let chosen;
  if (names.length) {
    for (const name of names) {
      if (!KNOWN.includes(name)) errors.push(`MODULES: "${name}" is not a module of Cronum Work (${KNOWN.join(', ')})`);
      else if (!there(name)) errors.push(`MODULES: ${name} is not checked out (git submodule update --init modules/${name})`);
    }
    const repeated = names.filter((name, i) => names.indexOf(name) !== i);
    if (repeated.length) errors.push(`MODULES: ${[...new Set(repeated)].join(', ')} more than once`);
    chosen = [...new Set(names)];
  } else {
    chosen = KNOWN.filter(there);
    const missing = KNOWN.filter((name) => !OPTIONAL.includes(name) && !there(name));
    if (!chosen.length) errors.push('No module is checked out: git submodule update --init');
    else if (production && missing.length) {
      errors.push(`${missing.join(', ')} not checked out (git submodule update --init); to run without it, name the modules in MODULES`);
    }
  }
  return { modules: errors.length ? [] : chosen.map((name) => ({ mount: name, entry: entryOf(root, name) })), errors };
}
