// Decisions 94 and 96: a path the caller chose that the system refuses, a root that only reads,
// and an absolute path inside its root; with the place and the message of a refusal of a root
// (decision 97) at the start of a call and in a system error.
import assert from 'node:assert/strict';
import { chmod, mkdir, mkdtemp, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { z } from 'zod';
import { dir, effect, envDir, inFile, marker, outFile, read, root, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const LIMIT = 4096;

const home = root('home', envDir('PATHS_HOME'), { does: 'holds the notes' });
const files = root('files', envDir('PATHS_FILES'), {
  does: 'holds the files the person names',
  readOnly: true,
});
const module = root('module', marker('go.mod'), { does: 'holds the module' });

const show = read({
  does: 'shows a note the caller names',
  input: z.object({ file: inFile(home, { as: 'note' }) }),
  example: { file: 'a.txt' },
  run: async ({ file }) => ({ file: file.rel, text: await file.text(LIMIT) }),
});

const save = effect({
  does: 'writes a note where the caller names',
  input: z.object({ file: outFile(home, { as: 'note' }) }),
  example: { file: 'a.txt' },
  plan: ({ file }, { files: writes }) => writes.write(file, 'x'),
});

const count = read({
  does: 'counts the files of a folder the caller names',
  input: z.object({ folder: dir(home, { as: 'folder' }) }),
  example: { folder: '.' },
  run: async ({ folder }) => {
    let n = 0;
    for await (const _ of folder.walk()) n += 1;
    return { n };
  },
});

const stored = read({
  does: 'reads a note of the tool by its own path',
  input: z.object({ rel: z.string() }),
  example: { rel: 'a.txt' },
  run: async ({ rel }) => ({
    text: await home.file(rel, { at: 'rel', as: 'note' }).text(LIMIT),
  }),
});

const take = effect({
  does: 'copies a file the person names into the notes',
  input: z.object({ from: inFile(files, { as: 'file' }), file: outFile(home, { as: 'note' }) }),
  example: { from: 'a.txt', file: 'a.txt' },
  plan: async ({ from, file }, { files: writes }) => writes.write(file, await from.text(LIMIT)),
});

// Each tries to change a file of the root that only reads, by every way a plan writes.
const into = effect({
  does: 'writes into the root that only reads',
  plan: (_, { files: writes }) =>
    writes.write(files.file('new/a.txt', { at: files, as: 'file' }), 'x'),
});

const changed = effect({
  does: 'changes a file of the root that only reads',
  replace: false,
  plan: (_, { files: writes }) =>
    writes.update(files.file('a.txt', { at: files, as: 'file' }), LIMIT, old => `${old}!`),
});

const listed = effect({
  does: 'writes over a listed file of the root that only reads',
  replace: 'always',
  plan: async (_, { files: writes }) => {
    const [first] = await files.list('.', '.txt', { at: files, as: 'file' });
    return first === undefined ? { none: true } : writes.write(first, 'x');
  },
});

const free = read({
  does: 'needs no module',
  run: () => ({ ok: true }),
});

const mod = read({
  does: 'says whether the module has a go.sum',
  run: () => ({ exists: module.file('go.sum', { at: module, as: 'sum' }).exists }),
});

const paths = tool({
  name: 'paths',
  version: '0.1.0',
  does: 'checks paths',
  roots: [home, files, module],
  commands: { show, save, count, stored, take, into, changed, listed, free, mod },
});

/** The folders a test took the rights of, given back before its scratch folder is removed. */
const sealedBy = new WeakMap<TestContext, string[]>();

async function folder(t: TestContext) {
  const made = await realpath(await mkdtemp(join(tmpdir(), 'adx-paths-')));
  t.after(async () => {
    for (const path of sealedBy.get(t) ?? []) await chmod(path, 0o700);
    await rm(made, { recursive: true, force: true });
  });
  return made;
}

async function seal(t: TestContext, path: string, mode: number) {
  await chmod(path, mode);
  sealedBy.set(t, [...(sealedBy.get(t) ?? []), path]);
}

// A data folder and a folder of the person's files, each with a.txt.
async function folders(t: TestContext) {
  const top = await folder(t);
  const data = join(top, 'data');
  const mine = join(top, 'mine');
  await mkdir(data);
  await mkdir(mine);
  await writeFile(join(data, 'a.txt'), 'note');
  await writeFile(join(mine, 'a.txt'), 'mine');
  return { top, data, mine, env: { PATHS_HOME: data, PATHS_FILES: mine } };
}

const answered = async (argv: string[], env: Record<string, string>, cwd?: string) => {
  const ran = await run(paths, argv, { env, ...(cwd === undefined ? {} : { cwd }) });
  const answer = answerIn(ran.out, z.unknown());
  const [issue] = answer.issues ?? [];
  return {
    exit: ran.exit,
    result: answer.result,
    issue: [issue?.code, answer.kind, issue?.path, issue?.message],
  };
};

test('a path the caller chose that the system refuses is PATH_REFUSED, kind fix', async t => {
  const { data, env } = await folders(t);
  await mkdir(join(data, 'locked'));
  await writeFile(join(data, 'locked', 'b.txt'), 'b');
  await seal(t, join(data, 'locked'), 0o000);
  const refused = ['PATH_REFUSED', 'fix'];
  assert.deepEqual((await answered(['show', '--file', 'locked/b.txt'], env)).issue, [
    ...refused,
    'file',
    'lstat of locked/b.txt failed with EACCES',
  ]);
  assert.deepEqual((await answered(['save', '--file', 'locked/c.txt'], env)).issue, [
    ...refused,
    'file',
    'lstat of locked/c.txt failed with EACCES',
  ]);
  assert.deepEqual((await answered(['count', '--folder', 'locked'], env)).issue, [
    ...refused,
    'folder',
    'scandir of locked failed with EACCES',
  ]);
  // the same error at a file the tool names by its own path stays the person's
  assert.deepEqual((await answered(['stored', '--rel', 'locked/b.txt'], env)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'rel',
    'lstat of locked/b.txt failed with EACCES',
  ]);
});

test('every other error at a path the caller chose stays SYSTEM_REFUSED, kind ask', async t => {
  const { top, env } = await folders(t);
  // a link to itself on the way into the root: ELOOP is no error of the list
  await symlink(join(top, 'loop'), join(top, 'loop'));
  const looped = join(top, 'loop', 'a.txt');
  assert.deepEqual((await answered(['show', '--file', looped], env)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'file',
    `realpath of ${join(top, 'loop')} failed with ELOOP`,
  ]);
});

test('a system error at a file of a root never shows the folder of the root to the handler', async t => {
  const { data, env } = await folders(t);
  await seal(t, data, 0o000);
  // the folder of the root itself stands at the root, the call adds where it lies
  assert.deepEqual((await answered(['count', '--folder', '.'], env)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'home',
    `scandir of the folder of the root home failed with EACCES, in ${data}`,
  ]);
});

test('a root that only reads takes no write, by any way a plan writes', async t => {
  const { mine, env } = await folders(t);
  for (const command of ['into', 'changed', 'listed']) {
    const { exit, issue } = await answered([command], env);
    assert.equal(exit, 2, command);
    assert.equal(issue[0], 'DECLARATION', command);
    assert.match(String(issue[3]), /into the root files, which only reads$/, command);
  }
  assert.deepEqual(await readdir(mine), ['a.txt']);
  // reading from it is what it is for
  const taken = await answered(['take', '--from', 'a.txt', '--file', 'b.txt'], env);
  assert.equal(taken.exit, 0);
});

test('a file to write into a root that only reads, and a readOnly of no boolean, are DECLARATION at startup', async () => {
  const shut = root('shut', envDir('SHUT_HOME'), { does: 'holds nothing', readOnly: true });
  const odd = root('odd', envDir('ODD_HOME'), {
    does: 'holds nothing',
    readOnly: 'yes' as unknown as boolean,
  });
  const put = effect({
    does: 'writes into the shut root',
    input: z.object({ out: outFile(shut, { as: 'file' }).describe('where it goes') }),
    example: { out: 'a.txt' },
    plan: ({ out }, { files: writes }) => writes.write(out, 'x'),
  });
  const kit = tool({ name: 'kit', version: '0', does: 'x', roots: [shut, odd], commands: { put } });
  const ran = await run(kit, ['schema']);
  const answer = answerIn(ran.out, z.unknown());
  assert.equal(ran.exit, 2);
  assert.deepEqual(answer.issues?.map(issue => issue.message).sort(), [
    'kit put has a file to write at out in the root shut, which only reads',
    'the root odd has a readOnly that is no boolean',
  ]);
});

test('a path field takes an absolute path whose real place lies inside its root', async t => {
  const { top, data, mine, env } = await folders(t);
  const shown = await answered(['show', '--file', join(data, 'a.txt')], env);
  assert.deepEqual(shown.result, { file: join(data, 'a.txt'), text: 'note' });
  const saved = await answered(['save', '--file', join(data, 'new', 'b.txt')], env);
  assert.deepEqual([saved.exit, (saved.result as { file: string }).file], [0, 'new/b.txt']);
  // a way in from outside counts by its real place
  await symlink(data, join(top, 'into'));
  const entered = await answered(['show', '--file', join(top, 'into', 'a.txt')], env);
  assert.deepEqual(entered.result, { file: join(top, 'into', 'a.txt'), text: 'note' });
  const taken = await answered(['take', '--from', join(mine, 'a.txt'), '--file', 'c.txt'], env);
  assert.equal(taken.exit, 0);
});

test('an absolute path outside its root, or through a link below it, is refused as a relative one is', async t => {
  const { top, data, mine, env } = await folders(t);
  const outside = (field: string, path: string) => [
    'PATH_OUTSIDE',
    'fix',
    field,
    `The note ${path} leads out of the root home`,
  ];
  const other = join(mine, 'a.txt');
  assert.deepEqual((await answered(['show', '--file', other], env)).issue, outside('file', other));
  const climbed = join(data, '..', 'mine', 'a.txt');
  assert.deepEqual(
    (await answered(['save', '--file', climbed], env)).issue,
    outside('file', climbed),
  );
  // a link above the root that leads out of it leads outside
  await symlink(mine, join(top, 'away'));
  const away = join(top, 'away', 'a.txt');
  assert.deepEqual((await answered(['show', '--file', away], env)).issue, outside('file', away));
  // below the root no link is followed, whether the path was written absolute or relative
  await symlink(mine, join(data, 'link'));
  for (const path of [join(data, 'link', 'a.txt'), 'link/a.txt']) {
    const { issue } = await answered(['show', '--file', path], env);
    assert.deepEqual(issue.slice(0, 3), ['NOT_A_FOLDER', 'fix', 'file'], path);
  }
  // a file the tool names by its own path takes no absolute one
  const own = await answered(['stored', '--rel', join(data, 'a.txt')], env);
  assert.equal(own.issue[0], 'PATH_OUTSIDE');
});

test('a refusal of a moved root at the start stands at the root, and no marker is looked for', async t => {
  const { top, data, env } = await folders(t);
  await mkdir(join(top, 'sealed', 'inner'), { recursive: true });
  await seal(t, join(top, 'sealed'), 0o000);
  const inner = join(top, 'sealed', 'inner');
  assert.deepEqual((await answered(['free', '--home', inner], env)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'home',
    `--home names ${inner}, and realpath failed with EACCES`,
  ]);
  assert.deepEqual((await answered(['free'], { ...env, PATHS_HOME: inner })).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'home',
    `PATHS_HOME names ${inner}, and realpath failed with EACCES`,
  ]);
  // a working directory no marker can be looked for in stops no command that needs none, and
  // one that needs it stands at the root of the marker
  const blind = join(top, 'blind');
  await mkdir(blind);
  await seal(t, blind, 0o600);
  assert.equal((await answered(['free'], env, blind)).exit, 0);
  assert.equal((await answered(['show', '--file', join(data, 'a.txt')], env, blind)).exit, 0);
  assert.deepEqual((await answered(['mod'], env, blind)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'module',
    `lstat failed with EACCES at ${blind}, on the way from ${blind} up to a folder that holds go.mod`,
  ]);
});
