/**
 * The kit's rules for a style sheet, on Work's own (suite-core docs/web-kit.md, «Same in every
 * module», rule 24; suite tools/css-rules.mjs): the look's sizes by name, never with a number
 * beside them (that fails); sides said logically, and layouts that change at the brand's widths,
 * 640 and 960 px (those warn, with where). The modules' and the kit's sheets are theirs, checked
 * by their own tests.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookFallbacks, physicalSides, layoutWidths } from '../server/suite/tools/css-rules.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Work's own sheets: the shell's and the host's pages' (home, calendar, day, split). */
const SHEETS = [
  ...readdirSync(path.join(ROOT, 'shell')).filter((f) => f.endsWith('.css')).map((f) => `shell/${f}`),
  ...readdirSync(path.join(ROOT, 'public', 'css')).filter((f) => f.endsWith('.css')).map((f) => `public/css/${f}`),
];
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
/** Where a side is physical on purpose: nowhere yet. */
const PHYSICAL = null;
/** The containers that are the frame, whose widths are the screen's. */
const FRAME = ['kit-app'];

test('the look\'s sizes are said by name, never with a number beside them', () => {
  assert.ok(SHEETS.includes('shell/shell.css') && SHEETS.includes('public/css/calendar.css'), 'Work\'s sheets are read');
  for (const file of SHEETS) {
    assert.deepEqual(lookFallbacks(read(file)).map((f) => `${file}:${f.line} ${f.text}`), [], file);
  }
});

test('sides are logical, physical only where a drawing runs left to right (warns)', (t) => {
  const found = SHEETS.flatMap((file) => physicalSides(read(file), { allow: PHYSICAL }).map((f) => `${file}:${f.line} ${f.text}`));
  for (const line of found) t.diagnostic(`physical side: ${line}`);
});

test('layouts change at the brand\'s widths, 640 and 960 (warns)', (t) => {
  const found = SHEETS.flatMap((file) => layoutWidths(read(file), { containers: FRAME }).map((f) => `${file}:${f.line} ${f.text}`));
  for (const line of found) t.diagnostic(`width off the brand's: ${line}`);
});
