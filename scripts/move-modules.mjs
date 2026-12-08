#!/usr/bin/env node
/**
 * Brings modules' latest main into Work in one pull request, with no new
 * version of Work (CLAUDE.md, Versions): run it as soon as a module's change
 * is merged.
 *
 *   node scripts/move-modules.mjs [notes projects …] [--note "…"] [--dry-run]
 *
 * Without names, every module whose main is ahead of its pin. Each pin moves
 * to its main's latest commit, and the CHANGELOG gets one line per module under
 * "## Unreleased": its version then, its version now, and the titles of the
 * pull requests merged in between (or --note's text). A module whose version
 * didn't change (its CI or docs) moves with no line: nothing changed for whoever
 * uses Work. Work's next release of its own takes the lines under its number. Nothing is checked out:
 * the commit is built from origin/main and pushed to a branch of its own, so
 * whatever this folder has checked out stays as it is. It ends with the pull
 * request's address; merging it, which deploys it, stays a step of its own.
 *
 * server/suite never moves here: it moves by hand, before a module that needs
 * it (a test checks it, and this pull request's CI would say so).
 *
 * The parts that decide (the options, the titles, the CHANGELOG, the commit)
 * are exported for test/move-modules.test.js; importing this file runs nothing.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const MODULES = { tasks: 'Tasks', projects: 'Projects', next: 'Next', notes: 'Notes', croc: 'Croc' };

/** Closed modules, outside this repository's licence: their line names the version only, never their pull requests. */
export const CLOSED = new Set(['croc']);

/** The command line: → { names, dryRun, note }; throws on a name that is no module. */
export function parseArgs(argv) {
  const args = [...argv];
  const flag = (name) => {
    const i = args.indexOf(name);
    if (i === -1) return false;
    args.splice(i, 1);
    return true;
  };
  const option = (name) => {
    const i = args.indexOf(name);
    if (i === -1) return null;
    const [, value] = args.splice(i, 2);
    return value;
  };
  const dryRun = flag('--dry-run');
  const note = option('--note');
  for (const name of args) {
    if (!MODULES[name]) throw new Error(`"${name}" is not a module: ${Object.keys(MODULES).join(', ')}`);
  }
  return { names: args, dryRun, note };
}

/** Of a module's commit messages between two pins, the titles of its merged pull requests worth a line. */
export function titlesOf(messages) {
  return messages
    .filter((m) => m.startsWith('Merge pull request'))
    .map((m) => m.split('\n').slice(1).find((line) => line.trim())?.trim())
    .filter((title) => title && !/^(CI|Tests?|Docs?)\b/i.test(title));
}

/** A module's line under "## Unreleased": `{ name, from, to, titles }`, or --note's text instead of the titles. */
export function changelogLine(move, note = null) {
  if (CLOSED.has(move.name)) return `- **${MODULES[move.name]} ${move.to}** (was ${move.from}): the optional closed module`;
  const what = note ?? (move.titles.length ? move.titles.join('; ') : 'see its pull requests');
  return `- **${MODULES[move.name]} ${move.to}** (was ${move.from}): ${what}`;
}

/** The lines of these moves: one per module whose version changed (`from` → `to`), none for the rest. */
export function changelogLines(moves, note = null) {
  return moves.filter((move) => move.from !== move.to).map((move) => changelogLine(move, note));
}

/** The CHANGELOG with `lines` first under "## Unreleased", the heading put back above the last release if it went. */
export function withUnreleased(text, lines) {
  let changelog = text.replace(/\r\n/g, '\n');
  const heading = '## Unreleased\n';
  // A release of Work takes the heading with its lines: the first move after it puts it back, above it.
  if (!changelog.includes(heading)) {
    const release = changelog.indexOf('\n## ');
    if (release === -1) throw new Error('CHANGELOG.md has neither "## Unreleased" nor a version to put it above');
    changelog = `${changelog.slice(0, release + 1)}${heading}\n${changelog.slice(release + 1)}`;
  }
  const [before, after] = changelog.split(heading);
  const rest = after.replace(/^\n?- Nothing yet\.\n/, '\n').replace(/^\n?/, '\n');
  return `${before}${heading}\n${lines.join('\n')}\n${rest}`.replace(/\n{3,}/g, '\n\n') + '\n';
}

/** The pull request's title and branch for these moves. */
export const titleOf = (moves) => `Modules: ${moves.map((m) => `${MODULES[m.name]} ${m.to}`).join(', ')}`;
export const branchOf = (moves) => `move/${moves.map((m) => `${m.name}-${m.to}`).join('-')}`;

const run = (cmd, argv, opts = {}) => execFileSync(cmd, argv, { encoding: 'utf8', ...opts }).trim();
const gitHere = (argv, opts) => run('git', argv, opts);
const gh = (argv, opts) => run('gh', argv, opts);

/**
 * The commit that moves each pin to its `head` and writes `changelog`, on top of `base`, built in
 * an index of its own: no checkout, index or branch of the repository changes. → its sha (not pushed).
 * `git(argv, opts)` runs git in the repository (this folder's, by default).
 */
export function commitMoves({ base, moves, changelog, message, git = gitHere }) {
  const index = path.join(os.tmpdir(), `work-move-${process.pid}.index`);
  const env = { ...process.env, GIT_INDEX_FILE: index };
  try {
    git(['read-tree', base], { env });
    for (const m of moves) git(['update-index', '--cacheinfo', `160000,${m.head},modules/${m.name}`], { env });
    const blob = git(['hash-object', '-w', '--stdin'], { input: changelog });
    git(['update-index', '--cacheinfo', `100644,${blob},CHANGELOG.md`], { env });
    const tree = git(['write-tree'], { env });
    return git(['commit-tree', tree, '-p', base, '-F', '-'], { input: message });
  } finally {
    fs.rmSync(index, { force: true });
  }
}

function fail(message) {
  console.error(`move-modules: ${message}`);
  process.exit(1);
}

function main() {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err) {
    fail(err.message);
  }
  const { names: args, dryRun, note } = parsed;
  const git = gitHere;

  // The organisation is origin's: the modules' URLs are relative to it (.gitmodules).
  const origin = git(['remote', 'get-url', 'origin']);
  const owner = origin.match(/github\.com[/:]([^/]+)\//)?.[1] ?? fail(`origin is not on GitHub: ${origin}`);

  git(['fetch', '-q', 'origin', 'main']);
  const base = git(['rev-parse', 'origin/main']);

  const pinOf = (name) => git(['ls-tree', base, `modules/${name}`]).split(/\s+/)[2];
  const versionAt = (name, sha) => JSON.parse(gh(['api', `repos/${owner}/${name}/contents/package.json?ref=${sha}`,
    '-H', 'Accept: application/vnd.github.raw'])).version;

  /** The titles of the pull requests merged into a module between two commits. */
  const mergedTitles = (name, from, to) => titlesOf(JSON.parse(gh(['api', `repos/${owner}/${name}/compare/${from}...${to}`,
    '--jq', '[.commits[].commit.message]'])));

  const moves = [];
  for (const name of args.length ? args : Object.keys(MODULES)) {
    const pin = pinOf(name);
    const head = gh(['api', `repos/${owner}/${name}/commits/main`, '--jq', '.sha']);
    if (pin === head) {
      if (args.length) console.log(`${MODULES[name]} is already at its main (${head.slice(0, 7)}).`);
      continue;
    }
    moves.push({
      name, pin, head,
      from: versionAt(name, pin), to: versionAt(name, head),
      titles: mergedTitles(name, pin, head),
    });
  }
  if (!moves.length) {
    console.log('Every module is at its main: nothing to move.');
    process.exit(0);
  }

  const lines = changelogLines(moves, note);
  const current = git(['show', `${base}:CHANGELOG.md`]);
  let updated = `${current.replace(/\r\n/g, '\n')}\n`;
  try {
    if (lines.length) updated = withUnreleased(current, lines);
  } catch (err) {
    fail(err.message);
  }

  const title = titleOf(moves);
  const branch = branchOf(moves);

  console.log(title);
  for (const line of lines) console.log(`  ${line}`);
  if (!lines.length) console.log('  (no version changed: no line in the CHANGELOG)');
  if (dryRun) {
    console.log(`(dry run: nothing pushed; it would be ${branch})`);
    process.exit(0);
  }

  // The commit, built in an index of its own from origin/main: no checkout moves.
  const message = `${title}\n\nEach module at its main, with no new version of Work.\n\n`
    + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n`;
  const commit = commitMoves({ base, moves, changelog: updated, message, git });
  git(['push', '-q', 'origin', `${commit}:refs/heads/${branch}`]);

  const body = [
    'Each module at its main, with no new version of Work (CLAUDE.md, Versions); the lines go under Unreleased.',
    '',
    ...(lines.length ? lines : ['No module changed its version: no line in the CHANGELOG.']),
    '',
    '🤖 Generated with [Claude Code](https://claude.com/claude-code)',
  ].join('\n');
  console.log(gh(['pr', 'create', '--base', 'main', '--head', branch, '--title', title, '--body', body]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
