/**
 * Work on another day, for what its calendar decides (test/opening.test.js), given to `node
 * --import`: its clock starts at TEST_NOW and runs from there, the first sweeps a host runs a
 * minute after it starts run at once, and when they are over DATA_DIR/.swept says so.
 */
import fs from 'node:fs';
import path from 'node:path';

const RealDate = Date;
const shift = RealDate.parse(process.env.TEST_NOW) - RealDate.now();

globalThis.Date = class extends RealDate {
  constructor(...args) {
    if (args.length) super(...args);
    else super(RealDate.now() + shift);
  }

  static now() { return RealDate.now() + shift; }
};

const AFTER_START = 60 * 1000;
const realSetTimeout = globalThis.setTimeout;
let waiting = 0;
globalThis.setTimeout = (fn, ms, ...args) => {
  if (ms !== AFTER_START) return realSetTimeout(fn, ms, ...args);
  waiting += 1;
  return realSetTimeout(() => {
    try {
      fn(...args);
    } finally {
      waiting -= 1;
      if (!waiting) fs.writeFileSync(path.join(process.env.DATA_DIR, '.swept'), '');
    }
  }, 10);
};
