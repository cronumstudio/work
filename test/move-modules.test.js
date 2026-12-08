/**
 * scripts/move-modules.mjs, the one that brings a module's merged change into Work (CLAUDE.md,
 * Modules): its options, the CHANGELOG's lines, the pull request's title and
 * branch, and the commit it builds, in a git repository of the test's own: never this checkout,
 * never GitHub (what it asks GitHub and pushes stays out of the test).
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  MODULES, parseArgs, titlesOf, changelogLine, changelogLines, withUnreleased, titleOf, branchOf, commitMoves,
} from '../scripts/move-modules.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

test('move-modules: its options, and a name that is no module stops it', () => {
  assert.deepEqual(Object.keys(MODULES), ['tasks', 'projects', 'next', 'notes', 'croc']);
  assert.deepEqual(parseArgs([]), { names: [], dryRun: false, note: null }, 'none: every module behind its main');
  assert.deepEqual(parseArgs(['notes', '--note', 'Pictures in notes', '--dry-run', 'tasks']),
    { names: ['notes', 'tasks'], dryRun: true, note: 'Pictures in notes' });
  assert.throws(() => parseArgs(['notes', 'focus']), /"focus" is not a module: tasks, projects, next, notes, croc/);
  // Run on its own it says so and stops before asking git or GitHub anything.
  const run = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'move-modules.mjs'), 'focus'], { encoding: 'utf8', timeout: 30000 });
  assert.equal(run.status, 1);
  assert.equal(run.stderr.trim(), 'move-modules: "focus" is not a module: tasks, projects, next, notes, croc');
});

test('move-modules: the titles of the pull requests merged, without CI, tests and docs', () => {
  assert.deepEqual(titlesOf([
    'Merge pull request #41 from cronumstudio/notes/pictures\n\nNotes 0.55.0: pictures in a note',
    'Merge pull request #42 from cronumstudio/tests/kit\n\nTests: the suite’s test kit',
    'Merge pull request #43 from cronumstudio/ci\n\nCI: one run per change',
    'Merge pull request #44 from cronumstudio/docs\n\n  \nDocs: the plan',
    'Merge pull request #45 from cronumstudio/x\n\n\n  Search: quicker  ',
    'Merge pull request #46 from cronumstudio/empty',
    'Notes: a commit straight on main',
    "Merge branch 'main' into notes/pictures\n\nSearch: from main",
  ]), ['Notes 0.55.0: pictures in a note', 'Search: quicker']);
});

test('move-modules: a line per module under Unreleased, put back above the last release when a release took it', () => {
  const move = { name: 'notes', from: '0.54.0', to: '0.55.0', titles: ['Notes 0.55.0: pictures', 'Search: quicker'] };
  const line = '- **Notes 0.55.0** (was 0.54.0): Notes 0.55.0: pictures; Search: quicker';
  assert.equal(changelogLine(move), line);
  assert.equal(changelogLine({ ...move, titles: [] }), '- **Notes 0.55.0** (was 0.54.0): see its pull requests');
  assert.equal(changelogLine(move, 'Pictures in notes'), '- **Notes 0.55.0** (was 0.54.0): Pictures in notes');
  // A closed module's line never carries its pull requests' titles.
  assert.equal(changelogLine({ ...move, name: 'croc' }, 'A note'), '- **Croc 0.55.0** (was 0.54.0): the optional closed module');
  // A module whose version didn't move (its CI, its docs) moves with no line: nothing changed for whoever uses Work.
  const same = { name: 'tasks', from: '1.130.0', to: '1.130.0', titles: ['CI: no CLA check'] };
  assert.deepEqual(changelogLines([same, move]), [line]);
  assert.deepEqual(changelogLines([same]), []);
  assert.equal(titleOf([move, { name: 'tasks', to: '1.105.0' }]), 'Modules: Notes 0.55.0, Tasks 1.105.0');
  assert.equal(branchOf([move, { name: 'tasks', to: '1.105.0' }]), 'move/notes-0.55.0-tasks-1.105.0');

  // The CHANGELOG as `git show` hands it to the script: without its last line end, which it puts back.
  const shown = (text) => text.trimEnd();
  const intro = '# Changelog\n\nWhat changes.\n';
  const release = '## 0.31.2 — 2026-10-26\n\n- **Something**: done.\n';
  // After a release: the heading comes back, above it.
  assert.equal(withUnreleased(shown(`${intro}\n${release}`), [line]), `${intro}\n## Unreleased\n\n${line}\n\n${release}`);
  // Under the heading, first, above the lines there already (a blank line between, as today).
  const earlier = '- **Tasks 1.105.0** (was 1.104.0): Lists: quicker';
  assert.equal(withUnreleased(shown(`${intro}\n## Unreleased\n\n${earlier}\n\n${release}`), [line]),
    `${intro}\n## Unreleased\n\n${line}\n\n${earlier}\n\n${release}`);
  // «Nothing yet» gives way.
  assert.equal(withUnreleased(shown(`${intro}\n## Unreleased\n\n- Nothing yet.\n\n${release}`), [line, earlier]),
    `${intro}\n## Unreleased\n\n${line}\n${earlier}\n\n${release}`);
  // Windows line ends come out as \n.
  assert.equal(withUnreleased(shown(`${intro}\n${release}`).replace(/\n/g, '\r\n'), [line]), `${intro}\n## Unreleased\n\n${line}\n\n${release}`);
  assert.throws(() => withUnreleased(shown(intro), [line]), /CHANGELOG\.md has neither "## Unreleased" nor a version to put it above/);

  // This repository's own CHANGELOG: the line goes above its latest version, and nothing else moves.
  const ours = shown(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n'));
  const updated = withUnreleased(ours, [line]);
  if (ours.includes('## Unreleased\n')) {
    assert.match(updated, /\n## Unreleased\n\n- \*\*Notes 0\.55\.0\*\* \(was 0\.54\.0\)/);
  } else {
    const at = ours.indexOf('\n## ') + 1;
    assert.equal(updated, `${ours.slice(0, at)}## Unreleased\n\n${line}\n\n${ours.slice(at)}\n`);
  }
});

/** A repository of the test's own, like Work's: a CHANGELOG and the modules as gitlinks. */
function repository(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'work-move-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const git = (argv, opts = {}) => execFileSync('git', argv, { cwd: dir, encoding: 'utf8', ...opts }).trim();
  git(['init', '-q', '-b', 'main']);
  for (const [key, value] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['commit.gpgsign', 'false'], ['core.autocrlf', 'false']]) git(['config', key, value]);
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '# Changelog\n\n## 0.1.0 — 2026-10-01\n\n- First.\n');
  git(['add', 'CHANGELOG.md']);
  for (const name of ['tasks', 'notes']) {
    fs.mkdirSync(path.join(dir, 'modules', name), { recursive: true });
    git(['update-index', '--add', '--cacheinfo', `160000,${(name === 'tasks' ? 'a' : 'b').repeat(40)},modules/${name}`]);
  }
  git(['commit', '-q', '-m', 'Work 0.1.0']);
  return { dir, git };
}

test('move-modules: the commit moves the pins and writes the CHANGELOG on top of main, and nothing checked out changes', (t) => {
  const { dir, git } = repository(t);
  const base = git(['rev-parse', 'HEAD']);
  const before = { status: git(['status', '--porcelain']), index: git(['ls-files', '--stage']), branches: git(['branch', '--list']) };
  const head = 'c'.repeat(40);
  const moves = [{ name: 'notes', head, from: '0.54.0', to: '0.55.0', titles: ['Search: quicker'] }];
  const changelog = withUnreleased(git(['show', `${base}:CHANGELOG.md`]), moves.map((m) => changelogLine(m)));
  const message = `${titleOf(moves)}\n\nEach module at its main, with no new version of Work.\n`;
  const index = path.join(os.tmpdir(), `work-move-${process.pid}.index`);

  const commit = commitMoves({ base, moves, changelog, message, git });
  assert.match(commit, /^[0-9a-f]{40}$/);
  assert.equal(git(['rev-parse', `${commit}^`]), base, 'on top of main');
  assert.equal(git(['log', '-1', '--format=%B', commit]), message.trim());
  assert.equal(git(['ls-tree', commit, 'modules/notes']).split(/\s+/).slice(0, 3).join(' '), `160000 commit ${head}`, 'Notes at its main');
  assert.equal(git(['ls-tree', commit, 'modules/tasks']).split(/\s+/)[2], 'a'.repeat(40), 'Tasks where it was');
  assert.equal(git(['show', `${commit}:CHANGELOG.md`]), changelog.trim());
  assert.match(changelog, /## Unreleased\n\n- \*\*Notes 0\.55\.0\*\* \(was 0\.54\.0\): Search: quicker\n\n## 0\.1\.0/);
  assert.deepEqual(git(['diff', '--name-only', base, commit]).split('\n').sort(), ['CHANGELOG.md', 'modules/notes']);

  // Built aside: HEAD, the index, the files and the branches are as they were, and its index is gone.
  assert.equal(git(['rev-parse', 'HEAD']), base);
  assert.deepEqual({ status: git(['status', '--porcelain']), index: git(['ls-files', '--stage']), branches: git(['branch', '--list']) }, before);
  assert.equal(fs.readFileSync(path.join(dir, 'CHANGELOG.md'), 'utf8'), '# Changelog\n\n## 0.1.0 — 2026-10-01\n\n- First.\n');
  assert.equal(fs.existsSync(index), false);
});
