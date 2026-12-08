/**
 * The host's own parts: which modules an install mounts, the one copy of
 * suite-core for all of them, and that each module's code was tested on a
 * suite-core this one already contains.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chooseModules, KNOWN } from '../server/modules.js';
import { oneSuite } from '../server/one-suite.mjs';
import { APP_VERSION } from '../server/version.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

test('the modules an install mounts: MODULES, or every one checked out, in the order they are offered', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'work-modules-'));
  try {
    for (const name of ['notes', 'tasks']) {
      fs.mkdirSync(path.join(dir, 'modules', name, 'server'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'modules', name, 'server', 'module.js'), 'export function createModule() { return {}; }\n');
    }
    const root = pathToFileURL(`${dir}${path.sep}`);
    assert.deepEqual(chooseModules('', root, { production: false }).modules.map((m) => m.mount), ['tasks', 'notes'], 'Tasks first, as offered');
    assert.deepEqual(chooseModules('notes', root).modules.map((m) => m.mount), ['notes']);
    assert.match(chooseModules('notes', root).modules[0].entry.href, /modules\/notes\/server\/module\.js$/);
    assert.deepEqual(chooseModules(' Notes , tasks ', root).modules.map((m) => m.mount), ['notes', 'tasks']);
    assert.match(chooseModules('focus', root).errors.join(), /"focus" is not a module of Cronum Work/);
    assert.match(chooseModules('next', root).errors.join(), /next is not checked out/);
    assert.match(chooseModules('notes,notes', root).errors.join(), /notes more than once/);
    assert.deepEqual(chooseModules('focus,notes', root).modules, [], 'with a mistake, nothing');
    assert.deepEqual(KNOWN, ['tasks', 'notes', 'projects', 'next', 'croc']);
    // In production, an app missing without MODULES stops the start (Croc, private, may be missing);
    // MODULES naming fewer is a choice.
    const lost = chooseModules('', root, { production: true });
    assert.deepEqual(lost.modules, []);
    assert.match(lost.errors.join(), /^projects, next not checked out .*name the modules in MODULES/);
    assert.deepEqual(chooseModules('tasks,notes', root, { production: true }).errors, []);
    for (const name of ['projects', 'next']) {
      fs.mkdirSync(path.join(dir, 'modules', name, 'server'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'modules', name, 'server', 'module.js'), 'export function createModule() { return {}; }\n');
    }
    assert.deepEqual(chooseModules('', root, { production: true }).modules.map((m) => m.mount), ['tasks', 'notes', 'projects', 'next'], 'without Croc');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'work-modules-'));
  try {
    assert.match(chooseModules('', pathToFileURL(`${empty}${path.sep}`)).errors.join(), /No module is checked out/);
  } finally {
    fs.rmSync(empty, { recursive: true, force: true });
  }
});

test('a clone without its submodules stops the image’s build, naming the command that checks them out', () => {
  // A plain `git clone` has the submodules' folders, empty: copying them works, and an image built
  // from it would only fail at its start. The build runs server/checked-out.js after copying them.
  const dockerfile = fs.readFileSync(path.join(ROOT, 'Dockerfile'), 'utf8');
  const copied = dockerfile.search(/^COPY modules \.\/modules$/m);
  const checked = dockerfile.search(/^RUN node server\/checked-out\.js$/m);
  assert.ok(copied > 0 && checked > copied, 'the Dockerfile checks the copy once suite-core and the modules are in');
  assert.ok(checked < dockerfile.search(/^CMD /m));

  // The temporary folder can itself be reached through a link (macOS's /var is /private/var).
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'work-checkout-')));
  const run = (from = dir) => {
    try {
      execFileSync(process.execPath, [path.join(from, 'server', 'checked-out.js')], { cwd: from, stdio: 'pipe', encoding: 'utf8' });
      return { status: 0, stderr: '' };
    } catch (err) {
      return { status: err.status, stderr: err.stderr };
    }
  };
  try {
    fs.mkdirSync(path.join(dir, 'server', 'suite'), { recursive: true });
    for (const file of ['checked-out.js', 'modules.js']) fs.copyFileSync(path.join(ROOT, 'server', file), path.join(dir, 'server', file));
    for (const name of ['tasks', 'notes', 'projects', 'next', 'croc']) fs.mkdirSync(path.join(dir, 'modules', name), { recursive: true });
    const command = 'git submodule update --init server/suite modules/tasks modules/notes modules/projects modules/next';

    const bare = run();
    assert.equal(bare.status, 1, 'empty folders stop the build');
    // Run through a linked folder, it still checks: the script's path and argv's differ there.
    const linked = `${dir}-link`;
    fs.symlinkSync(dir, linked, 'junction');
    try {
      const through = run(linked);
      assert.equal(through.status, 1, 'reached through a link, it still stops the build');
      assert.match(through.stderr, /Not checked out: server\/suite,/);
    } finally {
      fs.rmSync(linked, { recursive: false, force: true });
    }
    assert.match(bare.stderr, /Not checked out: server\/suite, modules\/tasks, modules\/notes, modules\/projects, modules\/next\./);
    assert.ok(bare.stderr.includes(command), bare.stderr);
    // The same command the README, the guide and the compose file give.
    for (const doc of ['README.md', 'docs/self-hosting.md', 'docker-compose.yml']) {
      assert.ok(fs.readFileSync(path.join(ROOT, doc), 'utf8').includes(command), doc);
    }

    fs.writeFileSync(path.join(dir, 'server', 'suite', 'host.js'), '');
    for (const name of ['tasks', 'notes', 'projects']) {
      fs.mkdirSync(path.join(dir, 'modules', name, 'server'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'modules', name, 'server', 'module.js'), '');
    }
    const one = run();
    assert.equal(one.status, 1);
    assert.match(one.stderr, /Not checked out: modules\/next\./, 'only what is missing is named');

    fs.mkdirSync(path.join(dir, 'modules', 'next', 'server'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'modules', 'next', 'server', 'module.js'), '');
    assert.deepEqual(run(), { status: 0, stderr: '' }, 'every part there, Croc missing: the build goes on');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a module’s suite-core is the host’s: one copy for all', () => {
  const suite = new URL('../server/suite/', import.meta.url).href;
  const platform = new URL('../modules/next/server/platform.js', import.meta.url).href;
  assert.equal(oneSuite('./suite/host.js', platform), `${suite}host.js`);
  assert.equal(oneSuite('../suite/web/base.js', new URL('../modules/next/server/x/y.js', import.meta.url).href), `${suite}web/base.js`);
  assert.equal(oneSuite('./store.js', platform), null, 'the module’s own files stay its own');
  assert.equal(oneSuite('node:fs', platform), null);
  assert.equal(oneSuite('./suite/app.js', new URL('../server/index.js', import.meta.url).href), null, 'the host’s own imports, as they are');
});

/** The commit a gitlink points at, in the repository at `cwd`. */
const pinned = (cwd, entry) => execFileSync('git', ['ls-tree', 'HEAD', entry], { cwd, encoding: 'utf8' }).split(/\s+/)[2];

test('every module was tested on a suite-core that the host’s already contains', () => {
  const host = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: path.join(ROOT, 'server', 'suite'), encoding: 'utf8' }).trim();
  assert.match(host, /^[0-9a-f]{40}$/);
  const behind = [];
  for (const name of KNOWN) {
    const dir = path.join(ROOT, 'modules', name);
    if (!fs.existsSync(path.join(dir, 'server', 'module.js'))) continue;
    const theirs = pinned(dir, 'server/suite');
    try {
      execFileSync('git', ['merge-base', '--is-ancestor', theirs, host], { cwd: path.join(ROOT, 'server', 'suite'), stdio: 'ignore' });
    } catch {
      behind.push(`modules/${name} pins suite-core ${theirs.slice(0, 7)}, which isn’t in the host’s (${host.slice(0, 7)}): move one of them`);
    }
  }
  assert.deepEqual(behind, []);
});

test('the version in package.json and server/version.js agree', () => {
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version, APP_VERSION);
});

test('the home opens the shell at once when this device kept the modules chosen, unless asked for the modules', () => {
  const js = fs.readFileSync(path.join(ROOT, 'public/js/home.js'), 'utf8');
  assert.ok(js.includes("localStorage.getItem('host.modules')"));
  assert.match(js, /return kept\?\.chosen && Array\.isArray\(kept\.modules\) \? SHELL : null;/);
  const start = js.slice(js.indexOf('async function start()'));
  assert.ok(start.indexOf('window.location.replace(known)') < start.indexOf('await startPage('), 'before asking anything');
  assert.ok(start.includes('const known = asked ? null : rememberedPath();'));
});
