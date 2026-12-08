/**
 * What the four open modules copy from each other: suite-core's tools/dup-check.mjs counts the
 * runs of 8 significant lines two of them or more both wrote, and this keeps that count from
 * growing. A function two modules will have is written once, in suite-core, with hooks for what
 * each one does its own way (CONVENTIONS.md); a copy that is meant raises COPIES here, on purpose,
 * in the same pull request. When the count goes down, COPIES goes down with it, so the room left
 * is never taken by a new copy.
 *
 *   npm test        node server/suite/tools/dup-check.mjs tasks=modules/tasks … --list 20
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { duplicates } from '../server/suite/tools/dup-check.mjs';

// 17 → 40 on purpose (2026-11-27): Tasks, Notes and Projects each got an import of other apps
// (server/import.js) on the same model, written in parallel, whose bundle checks and source-ref
// bookkeeping are alike. They move to suite-core as one piece next, and this comes down with them.
const COPIES = 39;
const MODULES = ['tasks', 'projects', 'notes', 'next'];
const roots = Object.fromEntries(MODULES.map((m) => [m, fileURLToPath(new URL(`../modules/${m}/`, import.meta.url))]));

test('the open modules copy no more code from each other than they did', () => {
  const { count, blocks } = duplicates(roots);
  const where = blocks.slice(0, 10)
    .map((b) => `  ${b.places.map((p) => `${p.module}/${p.file}:${p.from}-${p.to}`).join('  ')}`).join('\n');
  assert.ok(count <= COPIES, `${count} runs of 8 lines are in two modules or more, over the ${COPIES} allowed: `
    + `write the shared piece once, in suite-core, or raise COPIES on purpose. The biggest blocks:\n${where}`);
  assert.ok(count === COPIES, `${count} runs are copies now, fewer than the ${COPIES} allowed: lower COPIES to ${count}`);
});
