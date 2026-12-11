// The tests inside proto/, each run by Node from its tool's directory, as an author runs them:
// bin/, tests/seed and SKILL.md are relative to it. A skip or a todo of such a test shows in this
// run too, with its reason.
import assert from 'node:assert/strict';
import { lstatSync } from 'node:fs';
import { mkdir, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { filesOf } from '../utils/files.ts';
import { program, scratch } from '../utils/program.ts';
import { markedIn } from '../utils/tap.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** Four minutes for one test, far beyond the 40 s the longest test of ship takes. */
const TEST_TIMEOUT_MS = 240_000;
/** A minute more for the file, so its own timeout ends a hanging test first. */
const TIMEOUT_MS = 300_000;

type Found = { path: string; cwd: string };

/**
 * Every test file below proto/ of a repository, and the directory it runs from: the one above its
 * own, never above proto/. The walk of the layout test finds them, so it enters no node_modules/
 * and no link, and a test file that is a link itself is none.
 */
function testsIn(root: string): Found[] {
  return filesOf(root, 'proto')
    .filter(path => path.endsWith('.test.ts') && lstatSync(join(root, path)).isFile())
    .sort()
    .map(path => {
      const directory = dirname(path);
      return { path, cwd: directory === 'proto' ? directory : dirname(directory) };
    });
}

/** Runs one test file from its directory: its exit code, its whole report, and what it marked. */
async function ran(t: TestContext, root: string, found: Found) {
  const call = {
    home: await scratch(t),
    cwd: join(root, found.cwd),
    nodeOptions: ['--test-reporter=tap', `--test-timeout=${TEST_TIMEOUT_MS}`, '--test-force-exit'],
    timeout: TIMEOUT_MS,
  };
  const { exitCode, stdout, stderr } = await program(join(root, found.path), [], call);
  return { exitCode, report: `${stdout}${stderr}`, marked: markedIn(stdout) };
}

/** Writes each file, empty, below the directory. */
async function plant(directory: string, paths: readonly string[]) {
  for (const path of paths) {
    await mkdir(dirname(join(directory, path)), { recursive: true });
    await writeFile(join(directory, path), '');
  }
}

test('finds each test file below proto/, none in node_modules/ or behind a link, and runs it inside proto/', async t => {
  const root = await scratch(t);
  const outside = await scratch(t);
  await plant(root, [
    'proto/top.test.ts',
    'proto/a/c.test.ts',
    'proto/a/tests/b.test.ts',
    'proto/a/notes.md',
    'proto/node_modules/x/x.test.ts',
  ]);
  await plant(outside, ['y.test.ts']);
  await symlink(outside, join(root, 'proto', 'outside'));
  await symlink(join(outside, 'y.test.ts'), join(root, 'proto', 'linked.test.ts'));
  assert.deepEqual(testsIn(root), [
    { path: 'proto/a/c.test.ts', cwd: 'proto' },
    { path: 'proto/a/tests/b.test.ts', cwd: 'proto/a' },
    { path: 'proto/top.test.ts', cwd: 'proto' },
  ]);
});

test('a skip or a todo inside a test file shows in this run, with its reason', async t => {
  const root = await scratch(t);
  await mkdir(join(root, 'proto', 'tool', 'tests'), { recursive: true });
  const lines = [
    "import { test } from 'node:test';",
    "test('passes', () => {});",
    "test('skips here', t => t.skip('no program here'));",
    "test('is a todo', { todo: 'not written yet' }, () => {});",
    "test('holds a skip', t => t.test('inner # one', t => t.skip()));",
    '',
  ];
  await writeFile(join(root, 'proto', 'tool', 'tests', 'marked.test.ts'), lines.join('\n'));
  const found = { path: 'proto/tool/tests/marked.test.ts', cwd: 'proto/tool' };
  const { exitCode, report, marked } = await ran(t, root, found);
  assert.equal(exitCode, 0, report);
  assert.deepEqual(marked, [
    { name: 'skips here', skip: 'no program here' },
    { name: 'is a todo', todo: 'not written yet' },
    { name: 'holds a skip > inner # one', skip: true },
  ]);
});

test('every test file inside proto/ passes, run from its tool directory', async t => {
  const tests = testsIn(ROOT);
  assert.notDeepEqual(tests, []);
  for (const found of tests) {
    await t.test(found.path, async t => {
      const { exitCode, report, marked } = await ran(t, ROOT, found);
      assert.equal(exitCode, 0, report);
      for (const { name, ...directive } of marked) await t.test(name, directive);
    });
  }
});
