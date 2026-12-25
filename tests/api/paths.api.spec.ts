import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { z } from 'zod';
import {
  cwd as workingDir,
  dir,
  effect,
  envDir,
  inFile,
  marker,
  outFile,
  read,
  remote,
  root,
  tool,
  Written,
} from '@honeyglass/adx';
import type { Root } from '@honeyglass/adx';
import { mock, reply, run } from '@honeyglass/adx/test';
import { $try, shown, trySync$ } from '@honeyglass/utils/ts';
import { heard } from '../../dist/remote/index.js';
import { answerIn } from '../utils/answer.ts';

const LIMIT = 4096;

const home = root('home', envDir('PATHS_HOME'), { description: 'holds the notes' });
const files = root('files', envDir('PATHS_FILES'), {
  description: 'holds the files the person names',
  readOnly: true,
});
const module = root('module', marker('go.mod'), { description: 'holds the module' });

const show = read({
  description: 'shows a note the caller names',
  input: z.object({ file: inFile(home, { label: 'note' }) }),
  example: { file: 'a.txt' },
  output: z.object({ file: z.string(), text: z.string() }),
  run: async ({ file }) => ({ file: file.path, text: await file.text(LIMIT) }),
});

const save = effect({
  description: 'writes a note where the caller names',
  input: z.object({ file: outFile(home, { label: 'note' }) }),
  example: { file: 'a.txt' },
  plan: {
    output: Written,
    run: ({ file }, { files: writes }) => writes.write(file, 'x'),
  },
});

const append = effect({
  description: 'adds a mark to a note the caller names',
  input: z.object({ file: inFile(home, { label: 'note' }) }),
  example: { file: 'a.txt' },
  replace: false,
  plan: {
    output: Written,
    run: ({ file }, { files: writes }) => writes.update(file, LIMIT, old => `${old}!`),
  },
});

const back = effect({
  description: 'writes a note the caller names over',
  input: z.object({ file: inFile(home, { label: 'note' }) }),
  example: { file: 'a.txt' },
  replace: 'always',
  plan: {
    output: Written,
    run: ({ file }, { files: writes }) => writes.write(file, 'over'),
  },
});

const count = read({
  description: 'counts the files of a directory the caller names',
  input: z.object({ directory: dir(home, { label: 'directory' }) }),
  example: { directory: '.' },
  output: z.object({ n: z.number() }),
  run: async ({ directory }) => {
    let n = 0;
    for await (const _ of directory.walk()) n += 1;
    return { n };
  },
});

const texts = read({
  description: 'reads every file of a directory the caller names',
  input: z.object({ directory: dir(home, { label: 'directory' }) }),
  example: { directory: '.' },
  output: z.object({ all: z.array(z.string()) }),
  run: async ({ directory }) => {
    const all: string[] = [];
    for await (const file of directory.walk()) all.push(await file.text(LIMIT));
    return { all };
  },
});

const stored = read({
  description: 'reads a note of the tool by its own path',
  input: z.object({ path: z.string() }),
  example: { path: 'a.txt' },
  output: z.object({ text: z.string() }),
  run: async ({ path }) => ({
    text: await home.file(path, { at: 'path', label: 'note' }).text(LIMIT),
  }),
});

const take = effect({
  description: 'copies a file the person names into the notes',
  input: z.object({
    from: inFile(files, { label: 'file' }),
    file: outFile(home, { label: 'note' }),
  }),
  example: { from: 'a.txt', file: 'a.txt' },
  plan: {
    output: Written,
    run: async ({ from, file }, { files: writes }) => writes.write(file, await from.text(LIMIT)),
  },
});

const into = effect({
  description: 'writes into the root that only reads',
  plan: {
    output: Written,
    run: (_, { files: writes }) =>
      writes.write(files.file('new/a.txt', { at: files, label: 'file' }), 'x'),
  },
});

const changed = effect({
  description: 'changes a file of the root that only reads',
  replace: false,
  plan: {
    output: Written,
    run: (_, { files: writes }) =>
      writes.update(files.file('a.txt', { at: files, label: 'file' }), LIMIT, old => `${old}!`),
  },
});

const listed = effect({
  description: 'writes over a listed file of the root that only reads',
  replace: 'always',
  plan: {
    output: z.union([Written, z.object({ none: z.boolean() })]),
    run: async (_, { files: writes }) => {
      const [first] = await files.list('.', '.txt', { at: files, label: 'file' });
      return first === undefined ? { none: true } : writes.write(first, 'x');
    },
  },
});

const peek = read({
  description: 'answers what the refusals of two reads hold',
  output: z.object({ file: z.string(), listed: z.string() }),
  run: async () => {
    const file = await $try(() =>
      home.file('locked/b.txt', { at: home, label: 'note' }).text(LIMIT),
    );
    const [entry] = await home.list('sub', '.txt', { at: home, label: 'note' });
    const listed = await $try(async () => entry?.text(LIMIT));
    return { file: heldText(file.error), listed: heldText(listed.error) };
  },
});

const broke = read({
  description: 'breaks on a refusal of a read',
  output: z.object({}),
  run: async () => {
    const file = await $try(() =>
      home.file('locked/b.txt', { at: home, label: 'note' }).text(LIMIT),
    );
    throw new Error('the tool broke on the note', { cause: file.error });
  },
});

function heldText(error: unknown) {
  const texts: string[] = [];
  for (
    let link = error, depth = 0;
    typeof link === 'object' && link !== null && depth < 20;
    depth++
  ) {
    const held = link;
    texts.push(
      ...Object.getOwnPropertyNames(held).flatMap(name => {
        const value = Object.getOwnPropertyDescriptor(held, name)?.value;
        return typeof value === 'string' ? [value] : [];
      }),
    );
    link = 'cause' in held ? held.cause : undefined;
  }
  return texts.join('\n');
}

const modPeek = read({
  description: 'answers what the refusal of the look-up of the module holds',
  output: z.object({ held: z.string() }),
  run: () => {
    const looked = trySync$(() => module.file('go.sum', { at: module, label: 'sum' }).exists);
    return { held: heldText(looked.error) };
  },
});

const modBroke = read({
  description: 'breaks on a refusal of the look-up of the module',
  output: z.object({}),
  run: () => {
    const looked = trySync$(() => module.file('go.sum', { at: module, label: 'sum' }).exists);
    throw new Error('the tool broke on the module', { cause: looked.error });
  },
});

const free = read({
  description: 'needs no module',
  output: z.object({ ok: z.boolean() }),
  run: () => ({ ok: true }),
});

const mod = read({
  description: 'says whether the module has a go.sum',
  output: z.object({ exists: z.boolean() }),
  run: () => ({ exists: module.file('go.sum', { at: module, label: 'sum' }).exists }),
});

const paths = tool({
  name: 'paths',
  version: '0.1.0',
  description: 'checks paths',
  roots: [home, files, module],
  commands: {
    show,
    save,
    append,
    back,
    count,
    texts,
    stored,
    take,
    into,
    changed,
    listed,
    peek,
    broke,
    free,
    mod,
    'mod-peek': modPeek,
    'mod-broke': modBroke,
  },
});

const sealedBy = new WeakMap<TestContext, (() => unknown)[]>();

async function directory(t: TestContext) {
  const made = await realpath(await mkdtemp(join(tmpdir(), 'adx-paths-')));
  t.after(async () => {
    for (const unseal of sealedBy.get(t) ?? []) await unseal();
    await rm(made, { recursive: true, force: true });
  });
  return made;
}

async function seal(t: TestContext, path: string, mode: number) {
  await chmod(path, mode);
  sealedBy.set(t, [...(sealedBy.get(t) ?? []), () => chmod(path, 0o700)]);
}

function freeze(t: TestContext, path: string) {
  execFileSync('chflags', ['uchg', path]);
  sealedBy.set(t, [...(sealedBy.get(t) ?? []), () => execFileSync('chflags', ['nouchg', path])]);
}

const here = root('here', workingDir, { description: 'holds the files from here', readOnly: true });
const look = read({
  description: 'shows where a file the caller names lies',
  input: z.object({ from: inFile([here, files], { label: 'file' }) }),
  example: { from: 'a.txt' },
  output: z.object({ path: z.string(), typed: z.string(), text: z.string() }),
  run: async ({ from }) => ({ path: from.path, typed: from.typed, text: await from.text(LIMIT) }),
});
const glance = read({
  description: 'shows where a directory the caller names lies',
  input: z.object({ directory: dir([here, files], { label: 'directory' }) }),
  example: { directory: '.' },
  output: z.object({ path: z.string() }),
  run: async ({ directory }) => ({ path: directory.path }),
});
const keep = effect({
  description: 'copies a file the caller names into the notes',
  input: z.object({
    from: inFile([here, files], { label: 'file' }),
    file: outFile(home, { label: 'note' }),
  }),
  example: { from: 'a.txt', file: 'b.txt' },
  plan: {
    output: Written,
    run: async ({ from, file }, { files: writes }) => writes.write(file, await from.text(LIMIT)),
  },
});
const several = tool({
  name: 'several',
  version: '0',
  description: 'reads files from here and from the files',
  roots: [home, here, files],
  commands: { look, glance, keep },
});

async function directories(t: TestContext) {
  const top = await directory(t);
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
  const answer = answerIn(ran.stdout, z.unknown());
  const [issue] = answer.issues;
  return {
    exitCode: ran.exitCode,
    result: answer.result,
    issue: [issue?.code, answer.action, issue?.path, issue?.message],
  };
};

test('a path the caller chose that the system refuses is PATH_REFUSED, action fix', async t => {
  const { data, env } = await directories(t);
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
  assert.deepEqual((await answered(['count', '--directory', 'locked'], env)).issue, [
    ...refused,
    'directory',
    'scandir of locked failed with EACCES',
  ]);
  assert.deepEqual((await answered(['stored', '--path', 'locked/b.txt'], env)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'path',
    'lstat of locked/b.txt failed with EACCES',
  ]);
});

test('a file a walk of a directory field found is a path the caller chose', async t => {
  const { data, env } = await directories(t);
  await mkdir(join(data, 'sub'));
  await writeFile(join(data, 'sub', 'c.txt'), 'c');
  await seal(t, join(data, 'sub', 'c.txt'), 0o000);
  assert.deepEqual((await answered(['texts', '--directory', 'sub'], env)).issue, [
    'PATH_REFUSED',
    'fix',
    'directory',
    'open of sub/c.txt failed with EACCES',
  ]);
});

test(
  'a directory the system lets nobody change is PATH_REFUSED as a missing right is',
  { skip: process.platform !== 'darwin' && 'chflags is of macOS' },
  async t => {
    const { data, env } = await directories(t);
    await mkdir(join(data, 'frozen'));
    freeze(t, join(data, 'frozen'));
    assert.deepEqual((await answered(['save', '--file', 'frozen/a.txt'], env)).issue, [
      'PATH_REFUSED',
      'fix',
      'file',
      'open of frozen/a.txt failed with EPERM',
    ]);
  },
);

test('every other error at a path the caller chose stays SYSTEM_REFUSED, action ask', async t => {
  const { top, env } = await directories(t);
  await symlink(join(top, 'loop'), join(top, 'loop'));
  const looped = join(top, 'loop', 'a.txt');
  assert.deepEqual((await answered(['show', '--file', looped], env)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'file',
    `The note ${looped} leads through more than 32 links`,
  ]);
});

test('a system error at a file of a root never shows the directory of the root to the handler', async t => {
  const { data, env } = await directories(t);
  await seal(t, data, 0o000);
  assert.deepEqual((await answered(['count', '--directory', '.'], env)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'home',
    `scandir of the directory of the root home failed with EACCES, in ${data}`,
  ]);
});

test('a root under a link above it names its paths as any other root', async t => {
  const { top, mine } = await directories(t);
  await mkdir(join(top, 'w-real', 'data', 'locked'), { recursive: true });
  await writeFile(join(top, 'w-real', 'data', 'locked', 'b.txt'), 'b');
  await symlink(join(top, 'w-real'), join(top, 'w'));
  const data = join(top, 'w', 'data');
  const env = { PATHS_HOME: data, PATHS_FILES: mine };
  await seal(t, join(top, 'w-real', 'data', 'locked'), 0o000);
  const spellings = ['locked/b.txt', join(data, 'locked', 'b.txt')];
  for (const file of [...spellings, join(top, 'w-real', 'data', 'locked', 'b.txt')]) {
    assert.deepEqual(
      (await answered(['show', '--file', file], env)).issue,
      ['PATH_REFUSED', 'fix', 'file', 'lstat of locked/b.txt failed with EACCES'],
      file,
    );
  }
});

test('a refusal a handler takes holds no path of the root, in its message or any cause', async t => {
  const { top, mine } = await directories(t);
  const real = join(top, 'w-real', 'data');
  await mkdir(join(real, 'locked'), { recursive: true });
  await mkdir(join(real, 'sub'));
  await writeFile(join(real, 'locked', 'b.txt'), 'b');
  await writeFile(join(real, 'sub', 'c.txt'), 'c');
  await symlink(join(top, 'w-real'), join(top, 'w'));
  const env = { PATHS_HOME: join(top, 'w', 'data'), PATHS_FILES: mine };
  await seal(t, join(real, 'locked'), 0o000);
  await seal(t, join(real, 'sub', 'c.txt'), 0o000);
  const held = (await answered(['peek'], env)).result as { file: string; listed: string };
  assert.match(held.file, /lstat of locked\/b.txt failed with EACCES/);
  assert.match(held.listed, /open of sub\/c.txt failed with EACCES/);
  for (const text of [held.file, held.listed]) assert.equal(text.includes(top), false, text);
  const ran = await run(paths, ['broke'], { env });
  assert.equal(ran.exitCode, 2);
  assert.match(ran.stderr, /EACCES: permission denied, lstat/);
  assert.equal(ran.stderr.includes(join(real, 'locked', 'b.txt')), true);
  assert.equal(ran.stdout.includes(top), false);
});

test('a system error outside the root names the path as the caller wrote it', async t => {
  const { top, env } = await directories(t);
  await mkdir(join(top, 'wl-real', 'other', 'locked'), { recursive: true });
  await symlink(join(top, 'wl-real'), join(top, 'wl'));
  await seal(t, join(top, 'wl-real', 'other', 'locked'), 0o000);
  const written = join(top, 'wl', 'other', 'locked', 'x.txt');
  assert.deepEqual((await answered(['show', '--file', written], env)).issue, [
    'PATH_REFUSED',
    'fix',
    'file',
    `lstat of ${written} failed with EACCES`,
  ]);
});

test('a start check a handler meets keeps its system error for the answer of a bug alone', async t => {
  const { top, env } = await directories(t);
  const blind = join(top, 'blind');
  await mkdir(blind);
  await seal(t, blind, 0o600);
  const held = (await answered(['mod-peek'], env, blind)).result as { held: string };
  assert.match(held.held, /lstat failed with EACCES/);
  assert.equal(held.held.includes(top), false, held.held);
  const ran = await run(paths, ['mod-broke'], { env, cwd: blind });
  assert.equal(ran.exitCode, 2);
  assert.match(ran.stderr, /EACCES: permission denied, lstat/);
  assert.equal(ran.stderr.includes(join(blind, 'go.mod')), true);
});

test('a root that only reads takes no write, by any way a plan writes', async t => {
  const { mine, env } = await directories(t);
  for (const command of ['into', 'changed', 'listed']) {
    const { exitCode, issue } = await answered([command], env);
    assert.equal(exitCode, 2, command);
    assert.equal(issue[0], 'DECLARATION', command);
    assert.match(String(issue[3]), /into the root files, which only reads$/, command);
  }
  assert.deepEqual(await readdir(mine), ['a.txt']);
  const taken = await answered(['take', '--from', 'a.txt', '--file', 'b.txt'], env);
  assert.equal(taken.exitCode, 0);
});

test('a file to write into a root that only reads, and a readOnly of no boolean, are DECLARATION at startup', async () => {
  const shut = root('shut', envDir('SHUT_HOME'), { description: 'holds nothing', readOnly: true });
  const odd = root('odd', envDir('ODD_HOME'), {
    description: 'holds nothing',
    readOnly: 'yes' as unknown as boolean,
  });
  const put = effect({
    description: 'writes into the shut root',
    input: z.object({ out: outFile(shut, { label: 'file' }).describe('where it goes') }),
    example: { out: 'a.txt' },
    plan: {
      output: Written,
      run: ({ out }, { files: writes }) => writes.write(out, 'x'),
    },
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [shut, odd],
    commands: { put },
  });
  const ran = await run(kit, ['schema']);
  const answer = answerIn(ran.stdout, z.unknown());
  assert.equal(ran.exitCode, 2);
  assert.deepEqual(answer.issues.map(issue => issue.message).sort(), [
    'kit put has a file to write at out in the root shut, which only reads',
    'the root odd has a readOnly that is no boolean',
  ]);
});

test('a path field takes an absolute path whose real place lies inside its root', async t => {
  const { top, data, mine, env } = await directories(t);
  const shown = await answered(['show', '--file', join(data, 'a.txt')], env);
  assert.deepEqual(shown.result, { file: 'a.txt', text: 'note' });
  const saved = await answered(['save', '--file', join(data, 'new', 'b.txt')], env);
  assert.deepEqual([saved.exitCode, (saved.result as { file: string }).file], [0, 'new/b.txt']);
  await symlink(data, join(top, 'into'));
  const entered = await answered(['show', '--file', join(top, 'into', 'a.txt')], env);
  assert.deepEqual(entered.result, { file: 'a.txt', text: 'note' });
  const taken = await answered(['take', '--from', join(mine, 'a.txt'), '--file', 'c.txt'], env);
  assert.equal(taken.exitCode, 0);
});

test('an absolute path that enters the root through a link follows no link below the root', async t => {
  const { top, data, env } = await directories(t);
  const out = join(top, 'out');
  await mkdir(out);
  await mkdir(join(data, 'sub'));
  await writeFile(join(data, 'sub', 's.txt'), 's');
  await writeFile(join(data, 'target.txt'), 'target');
  await symlink(join(data, 'a.txt'), join(data, 'inlink.txt'));
  await symlink(join(data, 'sub'), join(data, 'inlinkdir'));
  await symlink(join(data, 'inlink.txt'), join(out, 'toInLink'));
  await symlink(join(data, 'inlinkdir'), join(out, 'toInLinkDir'));
  await symlink(join(data, 'target.txt'), join(out, 'toTarget'));
  await symlink(join(data, 'inlinkdir', 's.txt'), join(out, 'held'));
  const through =
    'The note inlinkdir/s.txt goes through inlinkdir, which is a link, not a directory';
  const reads: [string[], unknown[]][] = [
    [
      ['show', '--file', join(out, 'toInLink')],
      ['NOT_A_FILE', 'fix', 'file', 'The note inlink.txt is a link, not a regular file'],
    ],
    [
      ['show', '--file', join(out, 'toInLinkDir', 's.txt')],
      ['NOT_A_DIRECTORY', 'fix', 'file', through],
    ],
    [
      ['show', '--file', join(out, 'held')],
      ['NOT_A_DIRECTORY', 'fix', 'file', through],
    ],
    [
      ['count', '--directory', join(out, 'toInLinkDir')],
      ['NOT_A_DIRECTORY', 'fix', 'directory', 'The directory inlinkdir is a link, not a directory'],
    ],
  ];
  for (const [argv, issue] of reads) {
    assert.deepEqual((await answered(argv, env)).issue, issue, argv.join(' '));
  }
  const entered = await answered(['show', '--file', join(out, 'toTarget')], env);
  assert.deepEqual(entered.result, { file: 'target.txt', text: 'target' });
  const writes = [
    ['save', '--file', join(out, 'toInLink'), '--replace'],
    ['save', '--file', join(out, 'toTarget')],
    ['save', '--file', join(out, 'toTarget'), '--replace'],
  ];
  for (const argv of writes) {
    assert.equal((await answered(argv, env)).issue[0], 'PATH_OUTSIDE', argv.join(' '));
  }
  assert.deepEqual(
    [await readFile(join(data, 'a.txt'), 'utf8'), await readFile(join(data, 'target.txt'), 'utf8')],
    ['note', 'target'],
  );
  assert.equal((await lstat(join(data, 'inlink.txt'))).isSymbolicLink(), true);
  assert.equal((await lstat(join(out, 'toTarget'))).isSymbolicLink(), true);
  const inside = join(data, 'inlink.txt');
  assert.equal((await answered(['save', '--file', inside], env)).issue[0], 'ALREADY_EXISTS');
  assert.equal((await answered(['save', '--file', inside, '--replace'], env)).exitCode, 0);
  assert.deepEqual(
    [(await lstat(inside)).isFile(), await readFile(join(data, 'a.txt'), 'utf8')],
    [true, 'note'],
  );
});

test('a write of a file the caller chose to read follows no link at its end either', async t => {
  const { top, data, env } = await directories(t);
  const out = join(top, 'out');
  await mkdir(out);
  await writeFile(join(data, 'target.txt'), 'target');
  await symlink(join(data, 'target.txt'), join(out, 'toTarget'));
  await symlink('../data/target.txt', join(out, 'relToTarget'));
  await symlink(join(out, 'toTarget'), join(out, 'hop'));
  for (const command of ['append', 'back']) {
    for (const link of ['toTarget', 'relToTarget', 'hop']) {
      const { issue } = await answered([command, '--file', join(out, link)], env);
      assert.deepEqual(issue.slice(0, 3), ['PATH_OUTSIDE', 'fix', 'file'], `${command} ${link}`);
    }
  }
  assert.equal(await readFile(join(data, 'target.txt'), 'utf8'), 'target');
  assert.equal((await answered(['show', '--file', join(out, 'toTarget')], env)).exitCode, 0);
  assert.equal((await answered(['append', '--file', join(data, 'target.txt')], env)).exitCode, 0);
  assert.equal(await readFile(join(data, 'target.txt'), 'utf8'), 'target!');
});

test('the way in resolves no link below the root, and counts the links it follows', async t => {
  const { top, data, env } = await directories(t);
  const out = join(top, 'out');
  await mkdir(out);
  await mkdir(join(data, 'locked'));
  await writeFile(join(data, 'locked', 'b.txt'), 'b');
  await seal(t, join(data, 'locked'), 0o000);
  await symlink('loopin', join(data, 'loopin'));
  await symlink(join(data, 'loopin'), join(out, 'toLoopIn'));
  await symlink('nowhere', join(data, 'dangling'));
  await symlink(join(data, 'dangling'), join(out, 'toDangling'));
  await symlink(join(data, 'locked', 'b.txt'), join(out, 'toLocked'));
  const link = (name: string) => `The note ${name} is a link, not a regular file`;
  const rows: [string, unknown[]][] = [
    ['toLoopIn', ['NOT_A_FILE', 'fix', 'file', link('loopin')]],
    ['toDangling', ['NOT_A_FILE', 'fix', 'file', link('dangling')]],
    ['toLocked', ['PATH_REFUSED', 'fix', 'file', 'lstat of locked/b.txt failed with EACCES']],
  ];
  for (const [name, issue] of rows) {
    assert.deepEqual((await answered(['show', '--file', join(out, name)], env)).issue, issue, name);
  }
  await symlink('.', join(out, 'dot'));
  await symlink(data, join(out, 'toData'));
  const through = (dots: number) => `${out}/${'dot/'.repeat(dots)}toData/a.txt`;
  assert.equal((await answered(['show', '--file', through(31)], env)).exitCode, 0);
  for (const dots of [32, 40]) {
    const { issue } = await answered(['show', '--file', through(dots)], env);
    assert.deepEqual(issue.slice(0, 3), ['SYSTEM_REFUSED', 'ask', 'file'], `${dots}`);
  }
});

test('the way into the root takes time in step with its parts', async t => {
  const { top, data, env } = await directories(t);
  await symlink(data, join(top, 'toData'));
  const timed = async (parts: number) => {
    const path = `${top}/${'./'.repeat(parts)}toData/a.txt`;
    const start = performance.now();
    assert.equal((await answered(['show', '--file', path], env)).exitCode, 0);
    return performance.now() - start;
  };
  const small = await timed(32_000);
  const large = await timed(128_000);
  assert.ok(large < 8 * small + 200, `${Math.round(small)} ms, then ${Math.round(large)} ms`);
});

test('the way in takes the directories as the disk stores them, where the file system folds them', async t => {
  const { top, env } = await directories(t);
  const folds = existsSync(join(top, 'DATA'));
  if (folds === false) return t.skip('the file system does not fold case');
  const stored = join(top, 'u\u0308ber');
  await mkdir(stored);
  await writeFile(join(stored, 'a.txt'), 'nfd');
  const typed = [
    [join(top, 'DATA', 'a.txt'), env, 'note'],
    [join(top, '\u00fcber', 'a.txt'), { ...env, PATHS_HOME: stored }, 'nfd'],
  ] as const;
  for (const [path, moved, text] of typed) {
    const shown = await answered(['show', '--file', path], moved);
    assert.deepEqual(shown.result, { file: 'a.txt', text }, path);
  }
});

test('an absolute path outside its root, or through a link below it, is refused as a relative one is', async t => {
  const { top, data, mine, env } = await directories(t);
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
  await symlink(mine, join(top, 'away'));
  const away = join(top, 'away', 'a.txt');
  assert.deepEqual((await answered(['show', '--file', away], env)).issue, outside('file', away));
  await symlink(mine, join(data, 'link'));
  for (const path of [join(data, 'link', 'a.txt'), 'link/a.txt']) {
    const { issue } = await answered(['show', '--file', path], env);
    assert.deepEqual(issue.slice(0, 3), ['NOT_A_DIRECTORY', 'fix', 'file'], path);
  }
  const own = await answered(['stored', '--path', join(data, 'a.txt')], env);
  assert.equal(own.issue[0], 'PATH_OUTSIDE');
});

test('a refusal of a moved root at the start stands at the root, and no marker is looked for', async t => {
  const { top, data, env } = await directories(t);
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
  const blind = join(top, 'blind');
  await mkdir(blind);
  await seal(t, blind, 0o600);
  assert.equal((await answered(['free'], env, blind)).exitCode, 0);
  assert.equal((await answered(['show', '--file', join(data, 'a.txt')], env, blind)).exitCode, 0);
  assert.deepEqual((await answered(['mod'], env, blind)).issue, [
    'SYSTEM_REFUSED',
    'ask',
    'module',
    `lstat failed with EACCES at ${blind}, on the way from ${blind} up to a directory that holds go.mod`,
  ]);
});

test('a root at a fixed path reads its real directory, takes no option and no seed', async t => {
  const top = await directory(t);
  const real = join(top, 'assets-real');
  await mkdir(real);
  await writeFile(join(real, 'note.md'), 'tpl');
  await symlink(real, join(top, 'assets'));
  const assets = root('assets', join(top, 'assets'), {
    description: 'holds the templates',
    readOnly: true,
  });
  const tpl = read({
    description: 'shows the template',
    output: z.object({ text: z.string() }),
    run: async () => ({
      text: await assets.file('note.md', { at: assets, label: 'template' }).text(LIMIT),
    }),
  });
  const pick = read({
    description: 'shows a template the caller names',
    input: z.object({ file: inFile(assets, { label: 'template' }) }),
    example: { file: 'note.md' },
    output: z.object({ file: z.string(), text: z.string() }),
    run: async ({ file }) => ({ file: file.path, text: await file.text(LIMIT) }),
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [assets],
    commands: { tpl, pick },
  });
  const answer = async (argv: string[], options: Parameters<typeof run>[2] = {}) =>
    answerIn((await run(kit, argv, options)).stdout, z.unknown());
  assert.deepEqual((await answer(['tpl'])).result, { text: 'tpl' });
  assert.deepEqual((await answer(['pick', '--file', 'note.md'])).result, {
    file: 'note.md',
    text: 'tpl',
  });
  assert.equal((await answer(['tpl', '--assets', top])).issues[0]?.code, 'UNKNOWN_OPTION');
  const overview = (await answer(['schema'])).result as { roots: unknown[] };
  assert.deepEqual(overview.roots, [{ root: 'assets', description: 'holds the templates' }]);
  await assert.rejects(run(kit, ['tpl'], { seed: { assets: real } }), (error: unknown) => {
    const issues = (error as { issues?: { code: string; path?: string[] }[] }).issues;
    return issues?.map(i => [i.code, i.path?.join('.')]).join() === 'INVALID_INPUT,seed.assets';
  });
  assert.deepEqual(await readdir(real), ['note.md']);
});

test('a fixed path that is not absolute, or that may be written, is DECLARATION, and one not there is ROOT_NOT_FOUND', async t => {
  const top = await directory(t);
  const idle = read({
    description: 'needs no root',
    output: z.object({ ok: z.boolean() }),
    run: () => ({ ok: true }),
  });
  const declared = async (made: Parameters<typeof tool>[0]['roots']) => {
    const kit = tool({
      name: 'kit',
      version: '0',
      description: 'x',
      roots: made ?? [],
      commands: { idle },
    });
    const ran = await run(kit, ['idle']);
    return [ran.exitCode, answerIn(ran.stdout, z.unknown()).issues.map(issue => issue.message)];
  };
  const loose = root('loose', 'assets', { description: 'x', readOnly: true });
  const open = root('open', top, { description: 'x' } as { description: string; readOnly: true });
  const nul = root('nul', `${top}/a\0b`, { description: 'x', readOnly: true });
  const marked = root('marked', marker('go\0.mod'), { description: 'x' });
  assert.deepEqual(await declared([loose, open, nul, marked]), [
    2,
    [
      'the root loose lies at assets, no absolute path',
      'the root open lies at a fixed path, which only a root with readOnly: true takes',
      `the root nul lies at ${shown(`${top}/a\0b`)}, no absolute path`,
      `the root marked looks for ${shown('go\0.mod')}, no file name`,
    ],
  ]);
  const gone = root('gone', join(top, 'gone'), { description: 'x', readOnly: true });
  const use = read({
    description: 'reads a file of a root that is not there',
    output: z.object({ text: z.string() }),
    run: async () => ({ text: await gone.file('a.txt', { at: gone, label: 'file' }).text(LIMIT) }),
  });
  await writeFile(join(top, 'flat'), 'x');
  const flat = root('flat', join(top, 'flat'), { description: 'x', readOnly: true });
  const lay = read({
    description: 'reads a file of a root that is a file',
    output: z.object({ text: z.string() }),
    run: async () => ({ text: await flat.file('a.txt', { at: flat, label: 'file' }).text(LIMIT) }),
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [gone, flat],
    commands: { use, lay },
  });
  for (const [command, at] of [
    ['use', 'gone'],
    ['lay', 'flat'],
  ]) {
    const ran = answerIn((await run(kit, [command])).stdout, z.unknown());
    assert.deepEqual(
      ran.issues.map(issue => [issue.code, issue.path]),
      [['ROOT_NOT_FOUND', at]],
    );
  }
});

test('a field of several roots takes a relative path in the first and an absolute one in the first it leads into', async t => {
  const { top, data, mine, env } = await directories(t);
  const work = join(top, 'work');
  await mkdir(work);
  await writeFile(join(work, 'w.txt'), 'here');
  await mkdir(join(work, '~'));
  await writeFile(join(work, '~', 't.txt'), 'tilde');
  const deep = join(mine, 'deep');
  await mkdir(deep);
  await writeFile(join(deep, 'd.txt'), 'deep');
  await symlink(mine, join(top, 'toMine'));
  await symlink(mine, join(work, 'toMine'));
  const at = async (argv: string[], cwd: string) => {
    const answer = answerIn((await run(several, argv, { env, cwd })).stdout, z.unknown());
    const [issue] = answer.issues;
    return issue === undefined ? answer.result : [issue.code, issue.message];
  };
  const cases: [string, string, unknown][] = [
    ['w.txt', work, { path: 'w.txt', typed: 'w.txt', text: 'here' }],
    ['./w.txt', work, { path: 'w.txt', typed: './w.txt', text: 'here' }],
    ['~/t.txt', work, { path: '~/t.txt', typed: '~/t.txt', text: 'tilde' }],
    ['~/none.txt', work, ['FILE_NOT_FOUND', 'The file "~/none.txt" is not in the root here']],
    [join(mine, 'a.txt'), work, { path: 'a.txt', typed: join(mine, 'a.txt'), text: 'mine' }],
    [join(deep, 'd.txt'), deep, { path: 'd.txt', typed: join(deep, 'd.txt'), text: 'deep' }],
    ['../a.txt', deep, { path: 'a.txt', typed: '../a.txt', text: 'mine' }],
    [
      '../elsewhere/./x.txt',
      work,
      ['PATH_OUTSIDE', 'The file ../elsewhere/./x.txt leads out of the root here'],
    ],
    [
      join(top, 'x.txt'),
      work,
      ['PATH_OUTSIDE', `The file ${join(top, 'x.txt')} leads out of the root here`],
    ],
    [
      join(top, 'toMine', 'a.txt'),
      work,
      { path: 'a.txt', typed: join(top, 'toMine', 'a.txt'), text: 'mine' },
    ],
    [
      'toMine/a.txt',
      work,
      [
        'NOT_A_DIRECTORY',
        'The file toMine/a.txt goes through toMine, which is a link, not a directory',
      ],
    ],
  ];
  for (const [from, cwd, expected] of cases) {
    assert.deepEqual(await at(['look', '--from', from], cwd), expected, `${from} in ${cwd}`);
  }
  assert.deepEqual(await at(['glance', '--directory', '../deep'], join(mine, 'deep')), {
    path: 'deep',
  });
  const dry = await run(several, ['keep', '--from', 'w.txt', '--file', 'b.txt', '--dry-run'], {
    env,
    cwd: work,
  });
  const [step] = answerIn(dry.stdout, z.unknown()).next ?? [];
  assert.match(String(step?.command), new RegExp(` --from ${join(work, 'w.txt')} `));
  assert.deepEqual(await readdir(data), ['a.txt']);
});

test('a field of several roots takes only roots of the tool, at startup', async () => {
  const stray = root('stray', envDir('STRAY_HOME'), {
    description: 'holds nothing',
    readOnly: true,
  });
  const near = root('near', workingDir, {
    description: 'holds the files from here',
    readOnly: true,
  });
  const both = read({
    description: 'reads a file of two roots',
    input: z.object({ from: inFile([near, stray], { label: 'file' }) }),
    example: { from: 'a.txt' },
    output: z.object({}),
    run: () => ({}),
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [near],
    commands: { both },
  });
  const ran = await run(kit, ['schema']);
  assert.equal(ran.exitCode, 2);
  assert.deepEqual(
    answerIn(ran.stdout, z.unknown()).issues.map(issue => [issue.code, issue.message]),
    [
      [
        'DECLARATION',
        'kit both has a path field at from in the root stray, which is not in the roots of kit',
      ],
    ],
  );
});

test('a `..` out of the first root of a field steps from the real place of its directory', async t => {
  const top = await directory(t);
  for (const made of ['real/notes', 'real/w', 'c/b', 'h', 'w', 'mine/f']) {
    await mkdir(join(top, made), { recursive: true });
  }
  await writeFile(join(top, 'x.txt'), 'top-x');
  await writeFile(join(top, 'real', 'x.txt'), 'real-x');
  await writeFile(join(top, 'c', 'y.txt'), 'c-y');
  await writeFile(join(top, 'h', 'n.txt'), 'h-n');
  await writeFile(join(top, 'w', 'w.txt'), 'w');
  await symlink(join('real', 'notes'), join(top, 'notes'));
  await symlink('c', join(top, 'a'));
  await symlink(join('real', 'w'), join(top, 'lw'));
  await symlink(join('h', 'n.txt'), join(top, 'toHn'));
  await symlink('loop', join(top, 'loop'));
  const notes = root('notes', envDir('R_NOTES'), { description: 'holds notes', readOnly: true });
  const ab = root('ab', envDir('R_AB'), {
    description: 'holds a directory behind a link',
    readOnly: true,
  });
  const all = root('all', envDir('R_ALL'), { description: 'holds everything', readOnly: true });
  const notes2 = root('notes2', envDir('R_NOTES2'), { description: 'holds notes', readOnly: true });
  const near = root('near', workingDir, {
    description: 'holds the files from here',
    readOnly: true,
  });
  const mark = root('mark', marker('nothere.mod'), {
    description: 'holds nothing',
    readOnly: true,
  });
  const box = root('box', envDir('R_BOX'), { description: 'holds the notes' });
  const reader = (roots: Parameters<typeof inFile>[0]) =>
    read({
      description: 'reads a file the caller names',
      input: z.object({ from: inFile(roots, { label: 'file' }) }),
      example: { from: 'a.txt' },
      output: z.object({ path: z.string(), text: z.string() }),
      run: async ({ from }) => ({ path: from.path, text: await from.text(LIMIT) }),
    });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [notes, ab, all, notes2, near, mark, box],
    commands: {
      notesAll: reader([notes, all]),
      abAll: reader([ab, all]),
      nearAll: reader([near, all]),
      markAll: reader([mark, all]),
      notesAlone: reader([notes2, box]),
      markDir: read({
        description: 'names a directory the caller names',
        input: z.object({ directory: dir([mark, all], { label: 'directory' }) }),
        example: { directory: '.' },
        output: z.object({ path: z.string() }),
        run: async ({ directory }) => ({ path: directory.path }),
      }),
      rewrite: effect({
        description: 'rewrites a note the caller names',
        input: z.object({ from: inFile([near, box], { label: 'note' }) }),
        example: { from: 'a.txt' },
        plan: {
          output: Written,
          run: ({ from }, { files: writes }) => writes.write(from, 'NEW'),
        },
      }),
    },
  });
  const env = {
    R_NOTES: join(top, 'notes'),
    R_AB: join(top, 'a', 'b'),
    R_ALL: top,
    R_NOTES2: join(top, 'mine'),
    R_BOX: join(top, 'h'),
  };
  const at = async (argv: string[], cwd = join(top, 'w')) => {
    const answer = answerIn((await run(kit, argv, { env, cwd })).stdout, z.unknown());
    const [issue] = answer.issues;
    return issue === undefined ? answer.result : [issue.code, issue.path, issue.message];
  };
  const outOf = (path: string, root: string) => [
    'PATH_OUTSIDE',
    'from',
    `The file ${path} leads out of the root ${root}`,
  ];
  const cases: [string[], string | undefined, unknown][] = [
    [['notesAll', '--from', '../x.txt'], undefined, { path: 'real/x.txt', text: 'real-x' }],
    [['abAll', '--from', '../y.txt'], undefined, { path: 'c/y.txt', text: 'c-y' }],
    [['nearAll', '--from', '../x.txt'], join(top, 'lw'), { path: 'real/x.txt', text: 'real-x' }],
    [['notesAlone', '--from', '../mine/a.txt'], undefined, outOf('../mine/a.txt', 'notes2')],
    [
      ['nearAll', '--from', join(top, 'loop', 'a.txt')],
      undefined,
      [
        'NOT_A_DIRECTORY',
        'from',
        `The file loop/a.txt goes through loop, which is a link, not a directory`,
      ],
    ],
  ];
  for (const [argv, cwd, expected] of cases) {
    assert.deepEqual(await at(argv, cwd), expected, argv.join(' '));
  }
  for (const command of ['markAll', 'markDir']) {
    const argv = [command, command === 'markDir' ? '--directory' : '--from', '../mine/f'];
    const [code, path] = (await at(argv)) as unknown[];
    assert.deepEqual([code, path], ['ROOT_NOT_FOUND', 'mark'], command);
  }
  const written = await at(['rewrite', '--from', '../toHn', '--replace']);
  assert.deepEqual(written, ['PATH_OUTSIDE', 'from', 'The note ../toHn leads out of the root box']);
  assert.equal(await readFile(join(top, 'h', 'n.txt'), 'utf8'), 'h-n');
});

test('a NUL in a location is DECLARATION at startup, and in a moved directory a refusal at the root', async () => {
  const nul = root('nul', envDir('NUL_HOME', '~/a\0b'), { description: 'x', readOnly: true });
  const moved = root('moved', envDir('MOVED_HOME'), { description: 'x', readOnly: true });
  const idle = read({
    description: 'needs no root',
    output: z.object({ ok: z.boolean() }),
    run: () => ({ ok: true }),
  });
  const declared = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [nul],
    commands: { idle },
  });
  const ran = answerIn((await run(declared, ['idle'])).stdout, z.unknown());
  assert.deepEqual(
    ran.issues.map(issue => [issue.code, issue.message]),
    [['DECLARATION', `the root nul lies at ${shown('~/a\0b')}, no path`]],
  );
  const use = read({
    description: 'reads a file of the moved root',
    output: z.object({ text: z.string() }),
    run: async () => ({
      text: await moved.file('a.txt', { at: moved, label: 'file' }).text(LIMIT),
    }),
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [moved],
    commands: { use },
  });
  const moves: [string[], Record<string, string>][] = [
    [['use'], { MOVED_HOME: '/tmp/a\0b' }],
    [['use', '--moved', '/tmp/a\0b'], {}],
  ];
  for (const [argv, env] of moves) {
    const answer = answerIn((await run(kit, argv, { env })).stdout, z.unknown());
    assert.deepEqual(
      [answer.action, answer.issues.map(issue => [issue.code, issue.path])],
      ['fix', [['INVALID_INPUT', 'moved']]],
      argv.join(' '),
    );
  }
});

test('the kit copies no seed through a link an earlier seed brought', async t => {
  const top = await directory(t);
  const outside = join(top, 'outside');
  for (const made of ['outside', 'seedA', 'seedB/b', 'seedH', 'seedT']) {
    await mkdir(join(top, made), { recursive: true });
  }
  await symlink(outside, join(top, 'seedA', 'out'));
  await writeFile(join(top, 'seedB', 'b.txt'), 'b');
  await symlink(outside, join(top, 'seedH', '.tool'));
  await writeFile(join(top, 'seedT', 't.txt'), 't');
  const a = root('a', envDir('SEED_A', '~'), { description: 'holds a home with a link' });
  const b = root('b', envDir('SEED_B', '~/out/b'), {
    description: 'holds a directory behind the link',
  });
  const h = root('h', envDir('SEED_H', '~'), { description: 'holds a home with a link' });
  const tl = root('tl', envDir('SEED_T', '~/.tool'), {
    description: 'holds the directory of the tool',
  });
  const idle = read({
    description: 'needs no root',
    output: z.object({ ok: z.boolean() }),
    run: () => ({ ok: true }),
  });
  const lone = read({
    description: 'needs no root either',
    output: z.object({ ok: z.boolean() }),
    run: () => ({ ok: true }),
  });
  const cases: [Parameters<typeof tool>[0], Record<string, string>, string][] = [
    [
      { name: 'kit', version: '0', description: 'x', roots: [a, b], commands: { idle } },
      { a: join(top, 'seedA'), b: join(top, 'seedB') },
      'seed.b',
    ],
    [
      { name: 'kit', version: '0', description: 'x', roots: [h, tl], commands: { idle: lone } },
      { h: join(top, 'seedH'), tl: join(top, 'seedT') },
      'seed.tl',
    ],
  ];
  for (const [spec, seed, at] of cases) {
    await assert.rejects(run(tool(spec), ['idle'], { seed }), (error: unknown) => {
      const issues = (error as { issues?: { code: string; path?: string[] }[] }).issues;
      return issues?.map(i => [i.code, i.path?.join('.')]).join() === `INVALID_INPUT,${at}`;
    });
  }
  assert.deepEqual(await readdir(outside), []);
});

test('a refusal of a file or directory the tool ships is a bug of its install, and a path field keeps its actions', async t => {
  const top = await directory(t);
  const real = join(top, 'assets');
  for (const made of ['assets/sub', 'assets/dir.md', 'assets/locked', 'other']) {
    await mkdir(join(top, made), { recursive: true });
  }
  await writeFile(join(real, 'note.md'), 'tpl');
  await writeFile(join(real, 'big.md'), 'x'.repeat(LIMIT + 1));
  await writeFile(join(real, 'bad.md'), Buffer.from([0xff, 0xfe, 0xfd]));
  await writeFile(join(top, 'flat'), 'x');
  await symlink(join(top, 'other'), join(real, 'lnk'));
  await seal(t, join(real, 'locked'), 0o000);
  const assets = root('assets', real, { description: 'holds the templates', readOnly: true });
  const gone = root('gone', join(top, 'gone'), { description: 'holds nothing', readOnly: true });
  const flat = root('flat', join(top, 'flat'), { description: 'holds nothing', readOnly: true });
  const shipped = (of: Root, path: string) =>
    read({
      description: `reads ${path} the tool ships`,
      output: z.object({ text: z.string() }),
      run: async () => ({ text: await of.file(path, { at: of, label: 'icon' }).text(LIMIT) }),
    });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [assets, gone, flat],
    commands: {
      missing: shipped(assets, 'pin.png'),
      directory: shipped(assets, 'dir.md'),
      linked: shipped(assets, 'lnk/x.md'),
      locked: shipped(assets, 'locked/x.md'),
      unthere: shipped(gone, 'a.md'),
      file: shipped(flat, 'a.md'),
      listed: read({
        description: 'lists a directory the tool ships',
        output: z.object({ n: z.number() }),
        run: async () => ({
          n: (await assets.list('icons', '.png', { at: assets, label: 'icon' })).length,
        }),
      }),
      pick: read({
        description: 'reads a template the caller names',
        input: z.object({ file: inFile(assets, { label: 'template' }) }),
        example: { file: 'note.md' },
        output: z.object({ text: z.string() }),
        run: async ({ file }) => ({ text: await file.text(LIMIT) }),
      }),
    },
  });
  const actionOf = async (argv: string[]) => {
    const answer = answerIn((await run(kit, argv)).stdout, z.unknown());
    const [issue] = answer.issues;
    return [answer.action, issue?.code, issue?.path, issue?.hint];
  };
  const broken =
    'Stop and tell the person: the files the tool ships are missing or wrong, so its install is broken';
  const cases: [string[], unknown[]][] = [
    [['missing'], ['bug', 'FILE_NOT_FOUND', 'assets', broken]],
    [['directory'], ['bug', 'NOT_A_FILE', 'assets', broken]],
    [['linked'], ['bug', 'NOT_A_DIRECTORY', 'assets', broken]],
    [['listed'], ['bug', 'FILE_NOT_FOUND', 'assets', broken]],
    [['unthere'], ['bug', 'ROOT_NOT_FOUND', 'gone', broken]],
    [['file'], ['bug', 'ROOT_NOT_FOUND', 'flat', broken]],
  ];
  for (const [argv, expected] of cases) {
    assert.deepEqual(await actionOf(argv), expected, argv.join(' '));
  }
  assert.deepEqual((await actionOf(['locked'])).slice(0, 2), ['ask', 'SYSTEM_REFUSED']);
  const typed: [string, unknown[]][] = [
    ['pin.png', ['fix', 'FILE_NOT_FOUND', 'file']],
    ['dir.md', ['fix', 'NOT_A_FILE', 'file']],
    ['lnk/x.md', ['fix', 'NOT_A_DIRECTORY', 'file']],
    ['big.md', ['fix', 'INPUT_TOO_LARGE', 'file']],
    ['bad.md', ['ask', 'STORED_INVALID', 'file']],
  ];
  for (const [path, expected] of typed) {
    assert.deepEqual((await actionOf(['pick', '--file', path])).slice(0, 3), expected, path);
  }
});

const web = remote('web', { label: 'the web', public: true });
const gather = read({
  description: 'reads a posting and its notes, each a file or an address',
  input: z.object({
    posting: inFile([here, files], { label: 'posting', remote: web }),
    notes: z.array(inFile([here, files], { label: 'note', remote: web })).default([]),
  }),
  example: { posting: 'a.txt' },
  output: z.object({
    texts: z.array(z.string()),
    typed: z.array(z.string()),
    urls: z.array(z.string().nullable()),
  }),
  run: async ({ posting, notes }) => {
    const sources = [posting, ...notes];
    const texts = await Promise.all(sources.map(source => source.text(LIMIT)));
    const urls = sources.map(source => ('url' in source ? source.url : null));
    return { texts, typed: sources.map(source => source.typed), urls };
  },
});
const store = effect({
  description: 'stores the bytes of a posting, a file or an address, as a note',
  input: z.object({
    posting: inFile([here, files], { label: 'posting', remote: web }).describe(
      'the posting, a file or an https URL',
    ),
    notes: z.array(inFile([here, files], { label: 'note', remote: web })).default([]),
    file: outFile(home, { label: 'stored posting' }),
  }),
  example: { posting: 'a.txt', file: 'a.txt' },
  plan: {
    output: Written,
    run: async ({ posting, file }, { files: writes }) =>
      writes.write(file, await posting.bytes(LIMIT)),
  },
});
const reading = tool({
  name: 'reading',
  version: '0',
  description: 'reads files and addresses',
  roots: [home, here, files],
  remotes: [web],
  commands: { gather, store },
});

const JOBS = 'https://jobs.example.com';

async function gathered(
  t: TestContext,
  argv: string[],
  routes: Record<string, string | Uint8Array | ReturnType<typeof reply>>,
) {
  const { top, data, env } = await directories(t);
  await writeFile(join(top, 'w.txt'), 'here');
  await writeFile(join(top, 'a:b.txt'), 'colon');
  const asked: string[] = [];
  const mocks = [heard(mock(web, routes), route => void asked.push(route))];
  const ran = await run(reading, argv, { env, cwd: top, mocks });
  const answer = answerIn(ran.stdout, z.unknown());
  const issues = answer.issues.map(issue => [issue.code, issue.path]);
  const next = answer.next?.map(step => step.command);
  const { exitCode, stdout } = ran;
  return { exitCode, stdout, result: answer.result, issues, next, asked, top, data };
}

test('an inFile with a remote reads a file or an https address, each by .text() or .bytes()', async t => {
  const answer = await gathered(
    t,
    [
      'gather',
      '--posting',
      'w.txt',
      '--notes',
      'https://JOBS.example.com/1#apply',
      '--notes',
      'a:b.txt',
    ],
    { [`GET ${JOBS}/1`]: 'remote' },
  );
  assert.deepEqual(answer.result, {
    texts: ['here', 'remote', 'colon'],
    typed: ['w.txt', 'https://JOBS.example.com/1#apply', 'a:b.txt'],
    urls: [null, `${JOBS}/1`, null],
  });
  const stored = await gathered(t, ['store', '--posting', `${JOBS}/2`, '--file', 'b.txt'], {
    [`GET ${JOBS}/2`]: new Uint8Array([1, 255]),
  });
  assert.deepEqual([...(await readFile(join(stored.data, 'b.txt')))], [1, 255]);
});

test('a refused file and a refused address of one call stand in one answer, and nothing is sent', async t => {
  const answer = await gathered(
    t,
    [
      'gather',
      '--posting',
      'missing.txt',
      '--notes',
      `${JOBS}/1`,
      '--notes',
      `http://jobs.example.com/2`,
      '--notes',
      'https://ada:hunter2@jobs.example.com/3', // gitleaks:allow
      '--notes',
      'https://ada:hunter2@jobs example.com/4', // gitleaks:allow
    ],
    { [`GET ${JOBS}/1`]: 'remote' },
  );
  assert.deepEqual(
    [answer.exitCode, answer.issues, answer.asked],
    [
      1,
      [
        ['FILE_NOT_FOUND', 'posting'],
        ['URL_NOT_ALLOWED', 'notes.1'],
        ['URL_NOT_ALLOWED', 'notes.2'],
        ['URL_NOT_ALLOWED', 'notes.3'],
      ],
      [],
    ],
  );
  assert.equal(answer.stdout.includes('hunter2'), false);
});

test('a refusal of an address at its read stands at its place in the input', async t => {
  const gone = await gathered(
    t,
    ['gather', '--posting', 'w.txt', '--notes', 'w.txt', '--notes', `${JOBS}/9`],
    {
      [`GET ${JOBS}/9`]: reply(404, 'gone'),
    },
  );
  assert.deepEqual(gone.issues, [['SERVER_REFUSED', 'notes.1']]);
  const large = await gathered(
    t,
    ['gather', '--posting', 'w.txt', '--notes', 'w.txt', '--notes', `${JOBS}/1`],
    { [`GET ${JOBS}/1`]: 'x'.repeat(LIMIT + 1) },
  );
  assert.deepEqual(large.issues, [['INPUT_TOO_LARGE', 'notes.1']]);
});

test('a remote file a handler parsed itself has no place, so it is not read', async t => {
  const field = inFile(here, { label: 'posting', remote: web });
  const own = read({
    description: 'parses an address itself',
    output: z.object({ text: z.string() }),
    run: async () => ({ text: await field.parse(`${JOBS}/1`).text(LIMIT) }),
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [here],
    remotes: [web],
    commands: { own },
  });
  const asked: string[] = [];
  const { top } = await directories(t);
  const mocks = [heard(mock(web, { [`GET ${JOBS}/1`]: 'x' }), route => void asked.push(route))];
  const ran = await run(kit, ['own'], { cwd: top, mocks });
  const answer = answerIn(ran.stdout, z.unknown());
  assert.deepEqual(
    [answer.action, answer.issues.map(issue => issue.code), asked],
    ['bug', ['DECLARATION'], []],
  );
});

test('an inFile reads only through a public remote of the tool, at startup', async () => {
  const stray = remote('stray', { label: 'the stray web', public: true });
  const api = remote('api', { label: 'the api', url: 'https://api.example.com' });
  const near = root('near', workingDir, {
    description: 'holds the files from here',
    readOnly: true,
  });
  const take = read({
    description: 'reads a file or an address',
    input: z.object({
      from: inFile(near, { label: 'file', remote: stray }),
      // @ts-expect-error a server remote, as a tool without types gives it
      other: inFile(near, { label: 'file', remote: api }),
    }),
    example: { from: 'a.txt', other: 'a.txt' },
    output: z.object({}),
    run: () => ({}),
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [near],
    remotes: [api],
    commands: { take },
  });
  const ran = await run(kit, ['schema']);
  assert.equal(ran.exitCode, 2);
  assert.deepEqual(
    answerIn(ran.stdout, z.unknown()).issues.map(issue => [issue.code, issue.message]),
    [
      [
        'DECLARATION',
        'kit take has a file field at from that reads the remote stray, which is not in the remotes of kit',
      ],
      [
        'DECLARATION',
        'kit take has a file field at other that reads the remote api, which is not public',
      ],
    ],
  );
});

test('schema shows an inFile with a remote as a string, and a step names each address as typed and each file from /', async t => {
  const shown = answerIn((await run(reading, ['schema', 'store'])).stdout, z.unknown());
  const { input } = z
    .object({ input: z.object({ properties: z.record(z.string(), z.unknown()) }) })
    .parse(shown.result);
  assert.deepEqual(input.properties.posting, {
    description: 'the posting, a file or an https URL',
    type: 'string',
  });
  const argv = ['--posting', `${JOBS}/1#apply`, '--notes', 'w.txt', '--notes', `${JOBS}/2`];
  const dry = await gathered(t, ['store', ...argv, '--file', 'b.txt', '--dry-run'], {
    [`GET ${JOBS}/1`]: 'remote',
  });
  const notes = `--notes ${join(dry.top, 'w.txt')} --notes ${JOBS}/2`;
  assert.equal(
    dry.next?.[0]?.startsWith(`reading store --posting '${JOBS}/1#apply' ${notes} --file b.txt `),
    true,
    dry.next?.[0],
  );
});
