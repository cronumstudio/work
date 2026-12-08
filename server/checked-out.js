/**
 * Whether this copy of Work has what it runs on: suite-core (server/suite) and the four open
 * modules, each a submodule. A clone made without them has their folders, empty, so copying them
 * works and only the start fails, on a missing server/suite/host.js. The image's build runs this
 * file (Dockerfile) and stops with the command that checks them out, instead of making an image
 * that can never start.
 *
 *   node server/checked-out.js   → exit 0, or 1 naming what is missing and how to get it
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KNOWN, OPTIONAL } from './modules.js';

/** What must be there, by folder: the file that says it is checked out. */
export const REQUIRED = Object.freeze([
  ['server/suite', 'server/suite/host.js'],
  ...KNOWN.filter((name) => !OPTIONAL.includes(name)).map((name) => [`modules/${name}`, `modules/${name}/server/module.js`]),
]);

/** The command that checks them all out, by name (never --recursive: the modules' own suite-core isn't used). */
export const CHECKOUT = `git submodule update --init ${REQUIRED.map(([folder]) => folder).join(' ')}`;

/**
 * @param {URL} root  Work's folder
 * @returns {string[]} the folders of REQUIRED that aren't checked out
 */
export function missingParts(root) {
  return REQUIRED.filter(([, file]) => !fs.existsSync(fileURLToPath(new URL(file, root)))).map(([folder]) => folder);
}

/** A path with its links followed: Node follows them for import.meta.url, not for process.argv. */
const real = (file) => {
  try {
    return fs.realpathSync(file);
  } catch {
    return path.resolve(file);
  }
};
const ran = Boolean(process.argv[1]) && real(process.argv[1]) === real(fileURLToPath(import.meta.url));
if (ran) {
  const missing = missingParts(new URL('../', import.meta.url));
  if (missing.length) {
    console.error(`Not checked out: ${missing.join(', ')}. Work needs suite-core and the four modules. From the clone, run:\n\n  ${CHECKOUT}\n\nand build again.`);
    process.exit(1);
  }
}
