import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'zod';
import {
  code,
  cwd,
  dir,
  effect,
  envDir,
  existing,
  id,
  inFile,
  marker,
  multiline,
  outFile,
  read,
  root,
  step,
  tool,
  Written,
} from '@honeyglass/adx';
import { Refused } from '@honeyglass/adx';
import type { Root } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';
import { program } from '../utils/program.ts';

const SEED = fileURLToPath(new URL('../fixtures/seed', import.meta.url));
const MARKED = fileURLToPath(new URL('../fixtures/marked.program.ts', import.meta.url));

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the files of the test' });
const work = root('work', cwd, { description: 'holds the files of the test' });
const module = root('module', marker('go.mod'), { description: 'holds the files of the test' });

const names = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(file => file.stem);

const add = effect({
  description: 'remembers a friend',
  input: z.object({ name: id(), about: multiline().default('') }),
  example: { name: 'ada' },
  values: { name: existing(names) },
  plan: {
    output: Written,
    run: ({ name, about }, { files }) =>
      files.write(home.file(`friends/${name}.json`, { at: 'name', label: 'friend' }), about),
  },
});

const show = read({
  description: 'shows a file',
  input: z.object({ file: inFile(home, { label: 'file' }) }),
  example: { file: 'friends/ada.json' },
  output: z.object({ file: z.string(), text: z.string() }),
  run: async ({ file }) => ({ file: file.path, text: await file.text(8) }),
});

const save = effect({
  description: 'saves a file',
  input: z.object({ file: outFile(home, { label: 'file' }) }),
  example: { file: 'notes/a.txt' },
  plan: {
    output: Written,
    run: ({ file }, { files }) => files.write(file, 'saved'),
  },
});

const peek = read({
  description: 'reads a friend that the list of friends names',
  input: z.object({ name: z.string() }),
  example: { name: 'ada' },
  output: z.object({ text: z.string().optional() }),
  run: async ({ name }) => {
    const listed = (await home.list('friends', '.json', { at: home, label: 'friend' })).find(
      file => file.stem === name,
    );
    return { text: await listed?.text(8) };
  },
});

const ls = read({
  description: 'lists the JSON files of a directory of the data directory',
  input: z.object({ directory: z.string() }),
  example: { directory: 'friends' },
  output: z.object({ stems: z.array(z.string()) }),
  run: async ({ directory }) => ({
    stems: (await home.list(directory, '.json', { at: 'directory', label: 'file' })).map(
      f => f.stem,
    ),
  }),
});

const has = read({
  description: 'reads a file of the data directory when it exists',
  input: z.object({ path: z.string() }),
  example: { path: 'friends/ada.json' },
  output: z.object({ exists: z.boolean(), text: z.string().nullable() }),
  run: async ({ path }) => {
    const file = home.file(path, { at: 'path', label: 'file' });
    return { exists: file.exists, text: file.exists ? await file.text(8) : null };
  },
});

const lint = read({
  description: 'reads the Go files of a directory',
  input: z.object({ dir: dir(module, { label: 'directory' }) }),
  example: { dir: '.' },
  output: z.object({ texts: z.array(z.string()) }),
  run: async ({ dir }) => {
    const texts: string[] = [];
    for await (const file of dir.walk('.go')) texts.push(await file.text(100));
    return { texts };
  },
});

const walk = read({
  description: 'lists the Go files of a directory',
  input: z.object({ dir: dir(module, { label: 'directory' }) }),
  example: { dir: '.' },
  output: z.object({ dir: z.string(), found: z.array(z.string()) }),
  run: async ({ dir }) => {
    const found: string[] = [];
    for await (const file of dir.walk('.go')) found.push(file.path);
    return { dir: dir.path, found };
  },
});

const here = read({
  description: 'reads a file of the working directory',
  input: z.object({ file: inFile(work, { label: 'file' }) }),
  example: { file: 'a.txt' },
  output: z.object({ text: z.string() }),
  run: async ({ file }) => ({ text: await file.text(100) }),
});

const EchoInput = z.object({ word: z.string(), text: multiline().default('') });

const echo = read({
  description: 'answers its input',
  input: EchoInput,
  example: { word: 'hi' },
  output: EchoInput,
  run: input => input,
});

const store = effect({
  description: 'stores ada',
  plan: {
    output: z.object({ ...Written.shape, listed: z.number() }),
    run: async (_, { files }) => {
      const written = files.write(
        home.file('friends/ada.json', { at: home, label: 'friend' }),
        'Ada',
      );
      return {
        ...written,
        listed: (await home.list('friends', '.json', { at: home, label: 'friend' })).length,
      };
    },
  },
  next: () => [
    step(
      home.file('friends/ada.json', { at: home, label: 'friend' }).exists
        ? 'ada is stored'
        : 'ada is missing',
    ),
  ],
});

const slow = read({
  description: 'reads a file after a while',
  input: z.object({ file: inFile(home, { label: 'file' }) }),
  example: { file: 'f' },
  output: z.object({ text: z.string() }),
  run: async ({ file }) => {
    await delay(20);
    return { text: await file.text(100) };
  },
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home, work, module],
  commands: { add, show, save, peek, ls, has, lint, walk, here, echo, store, slow },
});

async function directory(t: TestContext) {
  const made = await mkdtemp(join(tmpdir(), 'adx-roots-'));
  t.after(() => rm(made, { recursive: true, force: true }));
  return made;
}

const answer = async (argv: string[], options: Parameters<typeof run>[2] = {}) => {
  const ran = await run(hello, argv, options);
  return { exitCode: ran.exitCode, ...answerIn(ran.stdout, z.unknown()) };
};

const codeOf = (a: { issues?: { code: string }[] }) => a.issues?.[0]?.code;

test('a data directory named by --home or the variable must exist, and the option wins', async t => {
  const data = await directory(t);
  await writeFile(join(data, 'file'), '');
  const cases: [string[], Record<string, string>][] = [
    [['--home', join(data, 'nope')], {}],
    [['--home', 'relative'], {}],
    [['--home', join(data, 'file')], {}],
    [[], { HELLO_HOME: '' }],
    [[], { HELLO_HOME: join(data, 'nope') }],
  ];
  for (const [moved, env] of cases) {
    const refused = await answer(['add', '--name', ...moved], { env });
    assert.deepEqual(
      [refused.exitCode, refused.action, codeOf(refused)],
      [1, 'ask', 'ROOT_NOT_FOUND'],
    );
  }
  const wins = await answer(['add', '--name', 'ada', '--home', data], {
    env: { HELLO_HOME: join(data, 'nope') },
  });
  assert.equal(wins.exitCode, 0);
  assert.deepEqual(await readdir(join(data, 'friends')), ['ada.json']);
});

test('a moved directory is carried into every command adx names, the default one is not', async t => {
  const data = await directory(t);
  const moved = await answer(['add', '--name', 'ada', '--dry-run'], { env: { HELLO_HOME: data } });
  assert.equal(moved.next?.[0]?.command, `hello add --name ada --home ${data}`);
  const stayed = await answer(['add', '--name', 'ada', '--dry-run']);
  assert.equal(stayed.next?.[0]?.command, 'hello add --name ada');
});

test('a moved directory with a character that does not show stands in a command as its bytes', async t => {
  const data = await directory(t);
  const cases = [
    [join(data, 'line\nbreak'), `$'${data}/line\\012break'`],
    [join(data, 'esc\x1bx'), `$'${data}/esc\\033x'`],
    [join(data, 'bidi\u202eevil'), `$'${data}/bidi\\342\\200\\256evil'`],
  ];
  for (const [moved, word] of cases) {
    await mkdir(moved);
    const added = await answer(['add', '--name', 'ada', '--dry-run'], {
      env: { HELLO_HOME: moved },
    });
    assert.equal(added.next?.[0]?.command, `hello add --name ada --home ${word}`);
  }
});

test('the default directory may be missing: it counts as empty, and only a real write creates it', async () => {
  const listed = await answer(['add', '--name']);
  assert.deepEqual(listed.result, { option: 'name', existing: [] });
  const dry = await answer(['store', '--dry-run']);
  assert.deepEqual([dry.exitCode, dry.code], [0, 'PLANNED']);
  assert.deepEqual(dry.result, { file: 'friends/ada.json', bytes: 3, replaces: false, listed: 0 });
  const real = await answer(['store']);
  assert.deepEqual(
    real.next?.map(step => step.description),
    ['ada is stored'],
  );
});

test('two calls at once each read and write in their own data directory', async t => {
  const [a, b] = [await directory(t), await directory(t)];
  await writeFile(join(a, 'f'), 'a');
  await writeFile(join(b, 'f'), 'b');
  const [first, second] = await Promise.all(
    [a, b].map(data => answer(['slow', '--file', 'f'], { env: { HELLO_HOME: data } })),
  );
  assert.deepEqual([first.result, second.result], [{ text: 'a' }, { text: 'b' }]);
});

test('in the test kit a root at an absolute place of its own lies in the scratch directory', async t => {
  const place = join(await directory(t), 'data');
  const placed = root('placed', envDir('PLACED_HOME', place), {
    description: 'holds the files of the test',
  });
  const keep = effect({
    description: 'keeps a note',
    plan: {
      output: Written,
      run: (_, { files }) =>
        files.write(placed.file('note.txt', { at: placed, label: 'note' }), 'x'),
    },
  });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [placed],
    commands: { keep },
  });
  assert.equal((await run(kit, ['keep'])).exitCode, 0);
  assert.equal(existsSync(place), false);
  // invoke runs no start check, so a root or tool of no name's form is refused where the directory is
  // made: in the scratch, `roots/<root>` and `~/.<tool>` would climb out of it
  const away = join(tmpdir(), 'adx-climbed');
  t.after(() => rm(away, { recursive: true, force: true }));
  const climbing = root('../../adx-climbed', envDir('CLIMBING_HOME', place), {
    description: 'holds the files of the test',
  });
  const dotted = root('home', envDir('DOTTED_HOME'), {
    description: 'holds the files of the test',
  });
  for (const [name, made] of [
    ['kit', climbing],
    ['./../../adx-climbed', dotted],
  ] as const) {
    const climb = effect({
      description: 'climbs',
      plan: {
        output: Written,
        run: (_, { files }) => files.write(made.file('note.txt', { at: made, label: 'note' }), 'x'),
      },
    });
    tool({ name, version: '0', description: 'x', roots: [made], commands: { climb } });
    for (const seed of [undefined, SEED]) {
      const invoked = await climb.invoke(
        {},
        seed === undefined ? {} : { seed: { [made.name]: seed } },
      );
      assert.deepEqual(
        invoked.issues?.map(i => i.code),
        ['DECLARATION'],
        name,
      );
    }
  }
  assert.equal(existsSync(away), false);
});

test('a plain string takes one line; multiline() takes line breaks and tabs', async () => {
  const refused: [string[], string][] = [
    [['--word', 'a\nb'], 'word'],
    [['--word', 'a\u001b[2J'], 'word'],
    [['--word', 'a', '--input', '{"text":"a\\u0007"}'], 'text'],
  ];
  for (const [argv, path] of refused) {
    const answered = await answer(['echo', ...argv]);
    assert.deepEqual([codeOf(answered), answered.issues?.[0]?.path], ['INVALID_INPUT', path]);
  }
  const passed = await answer(['echo', '--word', 'a', '--input', '{"text":"a\\nb\\tc"}']);
  assert.deepEqual(passed.result, { word: 'a', text: 'a\nb\tc' });
});

test('a name longer than 255 bytes is refused in the plan, and one of 255 bytes is written', async t => {
  const data = await directory(t);
  const env = { HELLO_HOME: data };
  const long = await answer(['save', '--file', `notes/${'a'.repeat(256)}`, '--dry-run'], { env });
  assert.deepEqual([long.action, codeOf(long)], ['fix', 'INVALID_INPUT']);
  const fits = await answer(['save', '--file', `notes/${'a'.repeat(255)}`], { env });
  assert.equal(fits.exitCode, 0);
  assert.deepEqual(await readdir(join(data, 'notes')), ['a'.repeat(255)]);
});

test('the seed of each root is copied into its directory, and a root without one starts empty', async t => {
  const seed = await directory(t);
  await mkdir(join(seed, 'friends'));
  await writeFile(join(seed, 'friends', 'ada.json'), 'Ada');
  const listed = await answer(['add', '--name'], { seed: { home: seed } });
  assert.deepEqual(listed.result, { option: 'name', existing: [{ value: 'ada' }] });
  const shown = await answer(['show', '--file', './friends//ada.json'], { seed: { home: seed } });
  assert.deepEqual(shown.result, { file: 'friends/ada.json', text: 'Ada' });
  // a root of the working directory gets its seed there, and home, named by none, is empty
  const worked = await directory(t);
  await writeFile(join(worked, 'a.txt'), 'here');
  const read = await answer(['here', '--file', 'a.txt'], { seed: { work: worked } });
  assert.deepEqual(read.result, { text: 'here' });
  const empty = await answer(['add', '--name'], { seed: { work: worked } });
  assert.deepEqual(empty.result, { option: 'name', existing: [] });
});

test('a seed of a root the tool does not have is refused before a directory is made', async t => {
  const seed = await directory(t);
  const refusal = (path: string) => (error: unknown) =>
    error instanceof Refused &&
    error.issues.map(issue => [issue.code, issue.path?.join('.')]).join() ===
      `INVALID_INPUT,${path}` &&
    // run() has no answer to read: the refusal names the seed of the test
    error.message.includes('fix the seed the test passes') &&
    error.message.includes('answer') === false;
  const typo = { seed: { hoem: seed } };
  // @ts-expect-error hello has no root hoem
  const rejected = run(hello, ['add', '--name'], typo);
  await assert.rejects(rejected, refusal('seed.hoem'));
  const invoked = await add.invoke({ name: 'ada' }, { seed: { hoem: seed } });
  assert.deepEqual(
    invoked.issues?.map(i => [i.code, i.path]),
    [['INVALID_INPUT', 'seed.hoem']],
  );
  // the kit fills a working directory only when it made it, never one the test names
  const cwd = await directory(t);
  await assert.rejects(
    run(hello, ['here', '--file', 'a.txt'], { cwd, seed: { work: seed } }),
    refusal('seed.work'),
  );
  assert.deepEqual(await readdir(cwd), []);
  // nor a directory the call names, by the variable of the root or by its option, in either form:
  // the call refuses the seed of a root it moved
  const calls: [string[], Parameters<typeof run>[2]][] = [
    [['add', '--name'], { env: { HELLO_HOME: cwd }, seed: { home: seed } }],
    [['add', '--name', '--home', cwd], { seed: { home: seed } }],
    [['add', '--name', `--home=${cwd}`], { seed: { home: seed } }],
  ];
  for (const [argv, options] of calls) {
    const moved = await answer(argv, options);
    assert.deepEqual(
      moved.issues?.map(i => [i.code, i.path]),
      [['INVALID_INPUT', 'seed.home']],
      argv.join(' '),
    );
  }
  const moved = await add.invoke(
    { name: 'ada' },
    { env: { HELLO_HOME: cwd }, seed: { home: seed } },
  );
  assert.deepEqual(
    moved.issues?.map(i => [i.code, i.path]),
    [['INVALID_INPUT', 'seed.home']],
  );
  assert.deepEqual(await readdir(cwd), []);
});

test('a path that leaves its root by its form is PATH_OUTSIDE', async t => {
  const data = await directory(t);
  const env = { HELLO_HOME: data };
  for (const file of ['../secret', '/etc/hosts', 'a/../../secret']) {
    const refused = await answer(['show', '--file', file], { env });
    assert.deepEqual([codeOf(refused), refused.issues?.[0]?.path], ['PATH_OUTSIDE', 'file']);
  }
  // a backslash is a sign of a name, as POSIX reads one
  assert.equal((await answer(['save', '--file', 'a\\b.txt'], { env })).exitCode, 0);
  assert.deepEqual(await readdir(data), ['a\\b.txt']);
});

test('a link or a file on the way of a path is NOT_A_DIRECTORY, for a read, a list and a write, in the dry run and the real run', async t => {
  const data = await directory(t);
  const outside = await directory(t);
  await writeFile(join(outside, 'secret'), 'x');
  await mkdir(join(data, 'real', 'sub'), { recursive: true });
  await writeFile(join(data, 'real', 'ada.json'), 'Ada');
  await mkdir(join(data, 'a'));
  await symlink('real', join(data, 'inside'));
  await symlink(outside, join(data, 'out'));
  await symlink(join(outside, 'newdir'), join(data, 'ghost'));
  await symlink(join(outside, 'newdir'), join(data, 'a', 'ghost'));
  await symlink('loop', join(data, 'loop'));
  await writeFile(join(data, 'plain'), '');
  const env = { HELLO_HOME: data };
  for (const way of ['inside', 'out', 'ghost', 'a/ghost', 'loop', 'plain']) {
    // a file of root.file() stands at its field, the directory of a list at the root (93, 97)
    const cases: [string[], string][] = [
      [['show', '--file', `${way}/ada.json`], 'file'],
      [['has', '--path', `${way}/ada.json`], 'path'],
      [['ls', '--directory', `${way}/sub`], 'home'],
      [['save', '--file', `${way}/x.txt`, '--dry-run'], 'file'],
      [['save', '--file', `${way}/x.txt`], 'file'],
    ];
    for (const [argv, path] of cases) {
      const refused = await answer(argv, { env });
      assert.deepEqual(
        [refused.action, codeOf(refused), refused.issues?.[0]?.path],
        ['fix', 'NOT_A_DIRECTORY', path],
        argv.join(' '),
      );
    }
  }
  assert.deepEqual(await readdir(outside), ['secret']);
  assert.deepEqual(await readdir(join(data, 'real')), ['ada.json', 'sub']);
});

test('exists is true for every entry that stands at the place, and a read after it refuses what is no regular file', async t => {
  const data = await directory(t);
  const outside = await directory(t);
  await writeFile(join(outside, 'kept'), 'kept');
  const friends = join(data, 'friends');
  await mkdir(join(friends, 'directory.json'), { recursive: true });
  await writeFile(join(friends, 'ada.json'), 'Ada');
  await symlink('ada.json', join(friends, 'inside.json'));
  await symlink('missing.json', join(friends, 'dangling.json'));
  await symlink('self.json', join(friends, 'self.json'));
  await symlink(join(outside, 'kept'), join(friends, 'out.json'));
  await symlink('directory.json', join(friends, 'dir.json'));
  assert.equal(spawnSync('mkfifo', [join(friends, 'pipe.json')]).status, 0);
  const env = { HELLO_HOME: data };
  const found = async (name: string) => answer(['has', '--path', `friends/${name}.json`], { env });
  assert.deepEqual((await found('ada')).result, { exists: true, text: 'Ada' });
  assert.deepEqual((await found('bob')).result, { exists: false, text: null });
  for (const name of ['inside', 'dangling', 'self', 'out', 'dir', 'directory', 'pipe']) {
    const refused = await found(name);
    assert.deepEqual([refused.action, codeOf(refused)], ['fix', 'NOT_A_FILE'], name);
  }
});

test('a walk names every entry with the suffix, enters only directories, and the read of one that is no regular file is NOT_A_FILE', async t => {
  const project = await directory(t);
  await writeFile(join(project, 'go.mod'), '');
  await mkdir(join(project, 'pkg', 'sub'), { recursive: true });
  await mkdir(join(project, 'other'));
  await writeFile(join(project, 'other', 'c.go'), 'c');
  await writeFile(join(project, 'pkg', 'b.go'), 'b');
  await writeFile(join(project, 'pkg', 'sub', 'a.go'), 'a');
  await symlink('b.go', join(project, 'pkg', 'link.go'));
  await symlink('../other', join(project, 'pkg', 'dir.go'));
  await symlink('../other', join(project, 'pkg', 'linked'));
  assert.equal(spawnSync('mkfifo', [join(project, 'pkg', 'pipe.go')]).status, 0);
  const walked = await answer(['walk', '--dir', 'pkg'], { cwd: project });
  assert.deepEqual(walked.result, {
    dir: 'pkg',
    found: ['pkg/b.go', 'pkg/dir.go', 'pkg/link.go', 'pkg/pipe.go', 'pkg/sub/a.go'],
  });
  const read = await answer(['lint', '--dir', 'pkg'], { cwd: project });
  assert.deepEqual([read.action, codeOf(read)], ['fix', 'NOT_A_FILE']);
  const plain = await answer(['lint', '--dir', 'pkg/sub'], { cwd: project });
  assert.deepEqual(plain.result, { texts: ['a'] });
  // a dir field is a directory reached through directories only
  for (const dir of ['pkg/linked', 'pkg/linked/x', 'pkg/b.go/x']) {
    const refused = await answer(['walk', '--dir', dir], { cwd: project });
    assert.deepEqual([codeOf(refused), refused.issues?.[0]?.path], ['NOT_A_DIRECTORY', 'dir'], dir);
  }
});

test('a file to read must exist and be a regular file, never a link, and a file to write must not be a directory', async t => {
  const data = await directory(t);
  const outside = await directory(t);
  await writeFile(join(outside, 'kept'), 'kept');
  await mkdir(join(data, 'friends'));
  await writeFile(join(data, 'friends', 'big.txt'), '123456789');
  await writeFile(join(data, 'friends', 'ada.json'), 'Ada');
  await symlink('ada.json', join(data, 'friends', 'link.json'));
  await symlink(join(outside, 'kept'), join(data, 'friends', 'out.json'));
  await writeFile(join(data, 'plain'), '');
  const env = { HELLO_HOME: data };
  // a refusal of the read inside the handler stands at the field too
  const cases: [string[], string, string][] = [
    [['show', '--file', 'friends/bob.json'], 'FILE_NOT_FOUND', 'file'],
    [['show', '--file', 'friends'], 'NOT_A_FILE', 'file'],
    [['show', '--file', 'friends/link.json'], 'NOT_A_FILE', 'file'],
    [['show', '--file', 'friends/out.json'], 'NOT_A_FILE', 'file'],
    [['show', '--file', 'friends/big.txt'], 'INPUT_TOO_LARGE', 'file'],
    [['save', '--file', 'friends'], 'NOT_A_FILE', 'file'],
    [['save', '--file', 'friends', '--replace'], 'NOT_A_FILE', 'file'],
    [['save', '--file', 'plain/a.txt'], 'NOT_A_DIRECTORY', 'file'],
  ];
  for (const [argv, code, path] of cases) {
    const refused = await answer(argv, { env });
    assert.deepEqual([codeOf(refused), refused.issues?.[0]?.path], [code, path], argv.join(' '));
  }
  assert.deepEqual((await readdir(join(data, 'friends'))).sort(), [
    'ada.json',
    'big.txt',
    'link.json',
    'out.json',
  ]);
});

test('a link at the target is ALREADY_EXISTS at its field, and --replace replaces the link, never what it leads to', async t => {
  const data = await directory(t);
  const outside = await directory(t);
  await writeFile(join(outside, 'kept'), 'kept');
  await mkdir(join(data, 'notes'));
  await symlink(join(outside, 'kept'), join(data, 'notes', 'a.txt'));
  const env = { HELLO_HOME: data };
  const refused = await answer(['save', '--file', 'notes/a.txt'], { env });
  assert.deepEqual([codeOf(refused), refused.issues?.[0]?.path], ['ALREADY_EXISTS', 'file']);
  assert.equal((await lstat(join(data, 'notes', 'a.txt'))).isSymbolicLink(), true);
  const saved = await answer(['save', '--file', 'notes/a.txt', '--replace'], { env });
  assert.equal(saved.exitCode, 0);
  const shown = await answer(['show', '--file', 'notes/a.txt'], { env });
  assert.deepEqual(shown.result, { file: 'notes/a.txt', text: 'saved' });
  assert.deepEqual(await readdir(outside), ['kept']);
  assert.equal(await readFile(join(outside, 'kept'), 'utf8'), 'kept');
});

test('root.list() names every entry with the suffix, and the read of one that is no regular file is NOT_A_FILE', async t => {
  const data = await directory(t);
  const outside = await directory(t);
  await writeFile(join(outside, 'kept'), 'kept');
  const friends = join(data, 'friends');
  await mkdir(join(friends, 'directory.json'), { recursive: true });
  await writeFile(join(friends, 'ada.json'), 'Ada');
  await writeFile(join(friends, 'notes.txt'), 'x');
  await symlink('ada.json', join(friends, 'link.json'));
  await symlink(join(outside, 'kept'), join(friends, 'out.json'));
  assert.equal(spawnSync('mkfifo', [join(friends, 'pipe.json')]).status, 0);
  const env = { HELLO_HOME: data };
  const listed = await answer(['add', '--name'], { env });
  assert.deepEqual(listed.result, {
    option: 'name',
    existing: [
      { value: 'ada' },
      { value: 'directory' },
      { value: 'link' },
      { value: 'out' },
      { value: 'pipe' },
    ],
  });
  assert.deepEqual((await answer(['peek', '--name', 'ada'], { env })).result, { text: 'Ada' });
  for (const name of ['directory', 'link', 'out', 'pipe']) {
    const refused = await answer(['peek', '--name', name], { env });
    assert.deepEqual([refused.action, codeOf(refused)], ['fix', 'NOT_A_FILE'], name);
  }
});

test('root.list() of a missing directory is empty, and anything else at its place is NOT_A_DIRECTORY', async t => {
  const data = await directory(t);
  const env = { HELLO_HOME: data };
  assert.deepEqual((await answer(['add', '--name'], { env })).result, {
    option: 'name',
    existing: [],
  });
  await mkdir(join(data, 'kept'));
  await writeFile(join(data, 'kept', 'ada.json'), 'Ada');
  for (const make of [
    () => writeFile(join(data, 'friends'), ''),
    () => symlink('kept', join(data, 'friends')),
  ]) {
    await rm(join(data, 'friends'), { force: true });
    await make();
    for (const argv of [
      ['add', '--name'],
      ['peek', '--name', 'ada'],
    ]) {
      const refused = await answer(argv, { env });
      assert.deepEqual(
        [refused.action, codeOf(refused)],
        ['fix', 'NOT_A_DIRECTORY'],
        argv.join(' '),
      );
    }
  }
});

test('a step carries a path as adx shows it, relative to its root', async () => {
  const planned = await answer(['save', '--file', './notes//a.txt', '--dry-run']);
  assert.equal(planned.next?.[0]?.command, 'hello save --file notes/a.txt');
});

test('a marker root is the nearest directory up from the working directory, and under the test kit none above a working directory the test names', async t => {
  const project = await directory(t);
  await writeFile(join(project, 'go.mod'), '');
  await mkdir(join(project, 'pkg', 'sub'), { recursive: true });
  await writeFile(join(project, 'pkg', 'b.go'), '');
  await writeFile(join(project, 'pkg', 'sub', 'a.go'), '');
  await writeFile(join(project, 'pkg', 'readme.md'), '');
  const sub = join(project, 'pkg', 'sub');
  const found = { dir: 'pkg', found: ['pkg/b.go', 'pkg/sub/a.go'] };
  // as a program, outside the kit, the walk goes up from the working directory
  const ran = await program(MARKED, ['walk', '--dir', './pkg/'], { home: sub });
  assert.deepEqual(answerIn(ran.stdout, z.unknown()).result, found);
  const walked = await answer(['walk', '--dir', './pkg/'], { cwd: project });
  assert.deepEqual(walked.result, found);
  assert.equal(
    codeOf(await answer(['walk', '--dir', 'go.mod'], { cwd: project })),
    'NOT_A_DIRECTORY',
  );
  // a link to a directory is no directory: adx follows no link below the root
  await symlink('pkg', join(project, 'linked'));
  assert.equal(
    codeOf(await answer(['walk', '--dir', 'linked'], { cwd: project })),
    'NOT_A_DIRECTORY',
  );
  // the kit reads no directory above the one the test named
  assert.equal(codeOf(await answer(['walk', '--dir', '.'], { cwd: sub })), 'ROOT_NOT_FOUND');
  const bare = await directory(t);
  assert.equal(codeOf(await answer(['walk', '--dir', '.'], { cwd: bare })), 'ROOT_NOT_FOUND');
});

test('a cwd root is the working directory of the call', async t => {
  const place = await directory(t);
  await writeFile(join(place, 'a.txt'), 'here');
  assert.deepEqual((await answer(['here', '--file', 'a.txt'], { cwd: place })).result, {
    text: 'here',
  });
});

test('id() takes letters, digits, - and _ only; multiline() takes line breaks', async () => {
  const bad = await answer(['add', '--name', 'a/b', '--dry-run']);
  assert.deepEqual([codeOf(bad), bad.issues?.[0]?.path], ['INVALID_INPUT', 'name']);
  const good = await answer([
    'add',
    '--name',
    'Ada_1-x',
    '--input',
    '{"about":"a\\nb"}',
    '--dry-run',
  ]);
  assert.equal(good.exitCode, 0);
});

test('an id() field needs a source in values, however the field is written', async () => {
  const named = (input: z.ZodObject) =>
    tool({
      name: 'hello',
      version: '0.1.0',
      description: 'x',
      commands: {
        show: read({ description: 'shows a friend', input, output: z.object({}), run: () => ({}) }),
      },
    });
  const bare = named(z.object({ name: id() }));
  const ran = answerIn((await run(bare, ['show', '--name', 'ada'])).stdout, z.unknown());
  assert.deepEqual(
    ran.issues?.map(i => [i.code, i.message]),
    [['DECLARATION', 'hello show has the id field name, and no source in values lists its values']],
  );
  const wrapped = named(z.object({ name: id().min(2).optional().describe('the friend') }));
  assert.equal(codeOf(answerIn((await run(wrapped, ['show'])).stdout, z.unknown())), 'DECLARATION');
  // an id inside a list, a union or a lazy schema is an id field too
  for (const field of [
    z.array(id()),
    z.union([id(), z.number()]),
    z.lazy(() => id()),
    z.array(z.lazy(() => id().optional())).default([]),
  ]) {
    const inner = named(z.object({ name: field }));
    const declared = answerIn((await run(inner, ['show'])).stdout, z.unknown());
    assert.equal(codeOf(declared), 'DECLARATION');
  }
  const plain = named(z.object({ name: z.string() }));
  assert.equal((await run(plain, ['show', '--name', 'ada'])).exitCode, 0);
  // add of the tool above gives its id() field the source existing(), so hello starts
  assert.equal((await answer(['add', '--name', 'ada', '--dry-run'])).exitCode, 0);
});

test('every command takes --home, and a field named like a root is a DECLARATION error', async () => {
  const help = await answer(['show', '--help']);
  const options = z
    .object({ options: z.array(z.object({ option: z.string() })) })
    .parse(help.result);
  assert.ok(options.options.some(option => option.option === '--home'));
  const clash = effect({
    description: 'x',
    input: z.object({ work: z.string() }),
    example: { work: 'a' },
    plan: {
      output: z.object({}),
      run: () => ({}),
    },
  });
  const broken = tool({
    name: 'b',
    version: '0',
    description: 'x',
    roots: [work],
    commands: { clash },
  });
  const ran = answerIn((await run(broken, ['clash', '--work', 'a'])).stdout, z.unknown());
  assert.equal(codeOf(ran), 'DECLARATION');
});

test('the tool called alone takes --home; a group alone and schema refuse it as changing nothing', async t => {
  const count = read({
    description: 'counts the friends',
    output: z.object({ count: z.number() }),
    run: async () => ({ count: (await names()).length }),
  });
  const greet = read({ description: 'greets the friends', output: z.object({}), run: () => ({}) });
  const friendly = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    roots: [home],
    commands: { friends: { count, greet } },
    start: async () => ((await names()).length === 0 ? [greet.step()] : [count.step()]),
  });
  const called = async (argv: string[], env: Record<string, string> = {}) => {
    const ran = await run(friendly, argv, { env });
    return { exitCode: ran.exitCode, stdout: ran.stdout, ...answerIn(ran.stdout, z.unknown()) };
  };
  const empty = await directory(t);
  const data = await directory(t);
  await mkdir(join(data, 'friends'));
  await writeFile(join(data, 'friends/ada.json'), '{}');
  // The answer of the tool alone depends on the directory; those of a group and of schema do not.
  const started = await called(['--home', data]);
  assert.deepEqual(
    [started.exitCode, started.next?.map(step => step.command)],
    [0, [`hello friends count --home ${data}`]],
  );
  const fresh = await called(['--home', empty]);
  assert.equal(fresh.next?.[0]?.command, `hello friends greet --home ${empty}`);
  for (const argv of [['friends'], ['schema']]) {
    const there = await called(argv, { HELLO_HOME: data });
    const here = await called(argv, { HELLO_HOME: empty });
    assert.equal(there.stdout, here.stdout);
  }
  const unchanged = (place: string, value: string) => [
    'UNKNOWN_OPTION',
    'home',
    `--home changes nothing here: ${place} answers the same in every directory, so leave it out (its value was ${value})`,
    place,
  ];
  for (const [argv, place] of [
    [['friends', '--home', data], 'hello friends'],
    [['--home', data, 'friends'], 'hello friends'],
    [['schema', '--home', data], 'hello schema'],
    [['--home', data, 'schema'], 'hello schema'],
    [['schema', `--home=${data}`], 'hello schema'],
  ] as const) {
    const refused = await called([...argv]);
    assert.deepEqual(
      [
        refused.exitCode,
        refused.issues?.map(issue => [
          issue.code,
          issue.path,
          issue.message,
          issue.next[0]?.command,
        ]),
      ],
      [1, [unchanged(place, data)]],
    );
  }
  // Each option is one issue that names its value, as a command answers an option it lacks.
  const twice = await called(['friends', '--home', data, `--home=${empty}`]);
  assert.deepEqual(
    twice.issues?.map(issue => [issue.code, issue.path, issue.message, issue.next[0]?.command]),
    [unchanged('hello friends', data), unchanged('hello friends', empty)],
  );
  // The directory is the value of --home, never a command word, also before a command.
  const before = await called(['--home', data, 'friends', 'count']);
  assert.deepEqual(
    before.issues?.map(issue => issue.code),
    ['OPTION_BEFORE_COMMAND'],
  );
  const cases: [string[], string[]][] = [
    [['--home', join(data, 'nope')], ['ROOT_NOT_FOUND']],
    [['--home'], ['MISSING_VALUE']],
    [['--home', data, '--home', empty], ['REPEATED_OPTION']],
    [['--home', data, '--strict'], ['OPTION_BEFORE_COMMAND']],
  ];
  for (const [argv, codes] of cases) {
    const refused = await called(argv);
    assert.deepEqual([refused.exitCode, refused.issues?.map(issue => issue.code)], [1, codes]);
  }
});

// A tool with a root and a group, without first steps of its own.
const lone = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  commands: {
    friends: {
      count: read({ description: 'counts the friends', output: z.object({}), run: () => ({}) }),
    },
  },
});

const loneIssues = async (argv: string[], env: Record<string, string> = {}) => {
  const ran = await run(lone, argv, { env });
  const answer = answerIn(ran.stdout, z.unknown());
  return [ran.exitCode, answer.issues?.map(i => [i.code, i.path, i.message, i.next[0]?.command])];
};

test('a step to the tool alone keeps the directory the call moved, by option or by variable', async t => {
  const data = await directory(t);
  // The answer of the tool alone depends on the directory, so its step keeps the directory.
  const alone = `hello --home ${data}`;
  const paint = ['UNKNOWN_COMMAND', undefined, 'hello has no command paint'];
  const needs = (option: string) => [
    'OPTION_BEFORE_COMMAND',
    option,
    `--${option} needs a command, and hello names none`,
  ];
  assert.deepEqual(await loneIssues(['paint', '--home', data]), [1, [[...paint, alone]]]);
  assert.deepEqual(await loneIssues(['--home', data, '--color']), [
    1,
    [[...needs('color'), alone]],
  ]);
  assert.deepEqual(await loneIssues(['--home', data, '--help']), [1, [[...needs('help'), alone]]]);
  assert.deepEqual(await loneIssues(['paint'], { HELLO_HOME: data }), [1, [[...paint, alone]]]);
  assert.deepEqual(await loneIssues(['paint']), [1, [[...paint, 'hello']]]);
});

test('a directory that fails is refused beside the mistake, and the step to the tool alone names no command', async t => {
  const data = await directory(t);
  const paint = ['UNKNOWN_COMMAND', undefined, 'hello has no command paint', undefined];
  // a refusal of a root itself stands at the root, at the start too
  const missing = (message: string) => ['ROOT_NOT_FOUND', 'home', message, undefined];
  const nope = join(data, 'nope');
  const cases: [string[], Record<string, string>, unknown[][]][] = [
    [
      ['paint', '--home', nope],
      {},
      [paint, missing(`--home names ${nope}, and no directory is there`)],
    ],
    [
      ['paint', '--home', 'relative'],
      {},
      [paint, missing('--home names relative, no absolute path')],
    ],
    [['paint', '--home='], {}, [paint, missing('--home names "", no absolute path')]],
    [
      ['paint'],
      { HELLO_HOME: nope },
      [paint, missing(`HELLO_HOME names ${nope}, and no directory is there`)],
    ],
    [
      ['--home', nope, '--color'],
      {},
      [
        [
          'OPTION_BEFORE_COMMAND',
          'color',
          '--color needs a command, and hello names none',
          undefined,
        ],
        missing(`--home names ${nope}, and no directory is there`),
      ],
    ],
    [
      ['paint', '--home', data, '--home', nope],
      {},
      [paint, ['REPEATED_OPTION', 'home', '--home came twice', undefined]],
    ],
    [
      ['paint', '--home'],
      {},
      [paint, ['MISSING_VALUE', 'home', '--home came without a value', undefined]],
    ],
  ];
  for (const [argv, env, issues] of cases) {
    assert.deepEqual(await loneIssues(argv, env), [1, issues], argv.join(' '));
  }
});

test('--version refuses the option of a root as changing nothing, and names --version alone', async t => {
  const data = await directory(t);
  const unchanged = [
    'UNKNOWN_OPTION',
    'home',
    `--home changes nothing here: hello --version answers the same in every directory, so leave it out (its value was ${data})`,
    'hello --version',
  ];
  assert.deepEqual(await loneIssues(['--home', data, '--version']), [1, [unchanged]]);
  assert.deepEqual(await loneIssues(['--version', `--home=${data}`]), [1, [unchanged]]);
});

// Every file names its field and its label, and a root says what it holds and can carry an issue.
const HOMED = fileURLToPath(new URL('../fixtures/homed.program.ts', import.meta.url));

const cvHome = root('home', envDir('CVS_HOME'), { description: 'holds the CVs' });
const Cv = z.object({ name: z.string() });
const CV_BYTES = 1000;
const noCv = code('NO_CV', 'ask', 'Create a CV first');

const cvFile = (name: string) => cvHome.file(`cvs/${name}.json`, { at: 'cv', label: 'CV' });

const cvShow = read({
  description: 'shows a CV',
  input: z.object({ cv: z.string() }),
  example: { cv: 'jane' },
  output: Cv,
  run: async ({ cv }) => cvFile(cv).json(CV_BYTES, Cv),
});

const cvPeek = read({
  description: 'shows the first bytes of a CV',
  input: z.object({ cv: z.string() }),
  example: { cv: 'jane' },
  output: z.object({ text: z.string() }),
  run: async ({ cv }) => ({ text: await cvFile(cv).text(4) }),
});

const cvHas = read({
  description: 'says whether a CV is there',
  input: z.object({ cv: z.string() }),
  example: { cv: 'jane' },
  output: z.object({ exists: z.boolean() }),
  run: ({ cv }) => ({ exists: cvFile(cv).exists }),
});

const cvSave = effect({
  description: 'saves a CV',
  input: z.object({ cv: z.string() }),
  example: { cv: 'jane' },
  plan: {
    output: Written,
    run: ({ cv }, { files }) => files.write(cvFile(cv), '{"name":"x"}'),
  },
});

const cvTouch = effect({
  description: 'changes a CV',
  input: z.object({ cv: z.string() }),
  example: { cv: 'jane' },
  replace: false,
  plan: {
    output: Written,
    run: ({ cv }, { files }) => files.update(cvFile(cv), CV_BYTES, old => `${old} `),
  },
});

const cvOpen = read({
  description: 'shows a CV the caller names by its path',
  input: z.object({ file: inFile(cvHome, { label: 'CV' }) }),
  example: { file: 'cvs/jane.json' },
  output: Cv,
  run: async ({ file }) => file.json(CV_BYTES, Cv),
});

const cvPick = read({
  description: 'shows the CV of a name, as the list of CVs finds it',
  input: z.object({ cv: z.string() }),
  example: { cv: 'jane' },
  output: z.object({ text: z.string().optional() }),
  run: async ({ cv }) => {
    const all = await cvHome.list('cvs', '.json', { at: 'cv', label: 'CV' });
    return { text: await all.find(file => file.stem === cv)?.text(CV_BYTES) };
  },
});

const cvWalk = read({
  description: 'reads every CV of a directory',
  input: z.object({ directory: dir(cvHome, { label: 'directory' }) }),
  example: { directory: 'cvs' },
  output: z.object({ texts: z.array(z.string()) }),
  run: async ({ directory }) => {
    const texts: string[] = [];
    for await (const file of directory.walk('.json')) texts.push(await file.text(CV_BYTES));
    return { texts };
  },
});

const cvFirst = read({
  description: 'shows the first CV, or refuses at the data directory',
  output: z.object({ text: z.string() }),
  run: async (_, { refuse }) => {
    const [cv] = await cvHome.list('cvs', '.json', { at: cvHome, label: 'CV' });
    if (cv === undefined) return refuse(noCv.at(cvHome, 'The data directory holds no CV'));
    return { text: await cv.text(CV_BYTES) };
  },
});

const noModule = code('NO_MODULE', 'fix', 'Run it inside a Go module');
const stray = root('stray', envDir('STRAY_HOME'), { description: 'holds nothing of this tool' });

const modFile = read({
  description: 'reads go.mod of the module',
  output: z.object({ text: z.string() }),
  run: async () => ({
    text: await module.file('go.mod', { at: module, label: 'module file' }).text(9),
  }),
});

const modList = read({
  description: 'lists the Go files of the module',
  output: z.object({ found: z.number() }),
  run: async () => ({
    found: (await module.list('.', '.go', { at: module, label: 'Go file' })).length,
  }),
});

const modPath = read({
  description: 'reads a Go file the caller names',
  input: z.object({ file: inFile(module, { label: 'Go file' }) }),
  example: { file: 'a.go' },
  output: z.object({ text: z.string() }),
  run: async ({ file }) => ({ text: await file.text(9) }),
});

const modNone = read({
  description: 'refuses at the module',
  output: z.object({}),
  run: (_, { refuse }) => refuse(noModule.at(module, 'The module holds nothing')),
});

const strayNone = read({
  description: 'refuses at a root of no tool',
  output: z.object({}),
  run: (_, { refuse }) => refuse(noCv.at(stray, 'The stray directory holds no CV')),
});

// Each reads cvs/<cv>.json, standing at a place the allow-list refuses, whether the file is there.
const misplaced = (at: () => string | Root) =>
  read({
    description: 'reads a CV at a wrong place',
    input: z.object({ cv: z.string() }),
    example: { cv: 'ok' },
    output: z.object({ text: z.string() }),
    run: async ({ cv }) => ({
      text: await cvHome.file(`cvs/${cv}.json`, { at: at(), label: 'CV' }).text(CV_BYTES),
    }),
  });

// Each lists cvs/*.json at a place the allow-list refuses, and reads no entry of the list.
const miscounted = (at: string | Root) =>
  read({
    description: 'counts the CVs at a wrong place',
    output: z.object({ n: z.number() }),
    run: async () => ({ n: (await cvHome.list('cvs', '.json', { at, label: 'CV' })).length }),
  });

const misasked = read({
  description: 'shows a CV its source offers from a list at a wrong place',
  input: z.object({ cv: z.string() }),
  example: { cv: 'ok' },
  values: {
    cv: async () =>
      (await cvHome.list('cvs', '.json', { at: 'cvv', label: 'CV' })).map(f => ({ value: f.stem })),
  },
  output: z.object({ cv: z.string() }),
  run: ({ cv }) => ({ cv }),
});

const cvExport = effect({
  description: 'writes a CV where the caller names',
  input: z.object({ out: outFile(cvHome, { label: 'CV' }) }),
  example: { out: 'cvs/jane.json' },
  plan: {
    output: Written,
    run: ({ out }, { files }) => files.write(out, '{"name":"x"}'),
  },
});

const modAt = read({
  description: 'says whether go.mod is there, at a field with a source',
  input: z.object({ cv: z.string() }),
  example: { cv: 'jane' },
  values: { cv: () => [{ value: 'jane' }] },
  output: z.object({ exists: z.boolean() }),
  run: () => ({ exists: module.file('go.mod', { at: 'cv', label: 'module file' }).exists }),
});

const blankAt = read({
  description: 'reads a CV with a blank at',
  output: z.object({ text: z.string() }),
  run: async () => ({ text: await cvHome.file('cvs/ok.json', { at: '  ', label: 'CV' }).text(9) }),
});

const blankLabel = read({
  description: 'reads a CV with a blank label',
  output: z.object({ text: z.string() }),
  run: async () => ({ text: await cvHome.file('cvs/ok.json', { at: cvHome, label: ' ' }).text(9) }),
});

const blankBoth = read({
  description: 'reads a CV with a blank at and a blank label',
  output: z.object({ text: z.string() }),
  run: async () => ({ text: await cvHome.file('cvs/ok.json', { at: '  ', label: ' ' }).text(9) }),
});

const cvs = tool({
  name: 'cvs',
  version: '0.1.0',
  description: 'keeps CVs',
  roots: [cvHome, module, work],
  commands: {
    show: cvShow,
    peek: cvPeek,
    has: cvHas,
    save: cvSave,
    touch: cvTouch,
    open: cvOpen,
    pick: cvPick,
    walk: cvWalk,
    first: cvFirst,
    'mod-file': modFile,
    'mod-list': modList,
    'mod-path': modPath,
    'mod-none': modNone,
    'mod-at': modAt,
    'stray-none': strayNone,
    typo: misplaced(() => 'cvv'),
    elsewhere: misplaced(() => module),
    astray: misplaced(() => stray),
    'count-typo': miscounted('cvv'),
    'count-elsewhere': miscounted(module),
    'ask-typo': misasked,
    export: cvExport,
    'blank-at': blankAt,
    'blank-label': blankLabel,
    'blank-both': blankBoth,
  },
});

// A data directory with a CV of each kind of trouble, and one that is fine; the CVs list in the
// order of their names, so the first is the directory.
async function cvData(t: TestContext) {
  const made = await directory(t);
  await mkdir(join(made, 'cvs', 'directory.json'), { recursive: true });
  await writeFile(join(made, 'cvs', 'jane.json'), '{');
  await writeFile(join(made, 'cvs', 'ok.json'), '{"name":"ok"}');
  await symlink('ok.json', join(made, 'cvs', 'link.json'));
  await writeFile(join(made, 'cvs', 'sealed.json'), '{}');
  await chmod(join(made, 'cvs', 'sealed.json'), 0o000);
  return made;
}

const cvIssue = async (argv: string[], home: string) => {
  const ran = await run(cvs, argv, { env: { CVS_HOME: home } });
  const [issue] = answerIn(ran.stdout, z.unknown()).issues ?? [];
  return [issue?.code, issue?.path, issue?.message];
};

test('every refusal of a file of root.file() stands at its field, and its message names its label', async t => {
  const data = await cvData(t);
  const cases: [string[], string, string][] = [
    [['show', '--cv', 'jane'], 'STORED_INVALID', 'The CV cvs/jane.json holds no JSON'],
    [
      ['show', '--cv', 'nobody'],
      'FILE_NOT_FOUND',
      'The CV cvs/nobody.json is not in the root home',
    ],
    [
      ['show', '--cv', 'directory'],
      'NOT_A_FILE',
      'The CV cvs/directory.json is a directory, not a regular file',
    ],
    [['peek', '--cv', 'ok'], 'STORED_INVALID', 'The CV cvs/ok.json holds more than 4 bytes'],
    [['save', '--cv', 'ok'], 'ALREADY_EXISTS', 'The CV cvs/ok.json exists and holds other bytes'],
    [['save', '--cv', 'link'], 'ALREADY_EXISTS', 'The CV cvs/link.json is a link'],
    [['touch', '--cv', 'link'], 'NOT_A_FILE', 'The CV cvs/link.json is a link, not a regular file'],
    [['pick', '--cv', 'link'], 'NOT_A_FILE', 'The CV cvs/link.json is a link, not a regular file'],
  ];
  for (const [argv, code, message] of cases) {
    assert.deepEqual(await cvIssue(argv, data), [code, 'cv', message], argv.join(' '));
  }
  // a system error stands there too, its path relative to the root; a file of the tool's own stays
  // SYSTEM_REFUSED, since another path cannot help
  assert.deepEqual(await cvIssue(['show', '--cv', 'sealed'], data), [
    'SYSTEM_REFUSED',
    'cv',
    'open of cvs/sealed.json failed with EACCES',
  ]);
  const wall = await directory(t);
  await writeFile(join(wall, 'cvs'), 'x');
  assert.deepEqual(await cvIssue(['save', '--cv', 'x'], wall), [
    'NOT_A_DIRECTORY',
    'cv',
    'The CV cvs/x.json goes through cvs, which is a file, not a directory',
  ]);
  assert.deepEqual((await cvIssue(['has', '--cv', 'x'], wall)).slice(0, 2), [
    'NOT_A_DIRECTORY',
    'cv',
  ]);
  // a system error of the commit too, when the file is written and when its directory is made; the
  // directory stays empty, so the removal of the scratch directory needs no right in it
  const shut = await directory(t);
  await mkdir(join(shut, 'cvs'));
  await chmod(join(shut, 'cvs'), 0o555);
  assert.deepEqual((await cvIssue(['save', '--cv', 'x'], shut)).slice(0, 2), [
    'SYSTEM_REFUSED',
    'cv',
  ]);
  const [code, path, message] = await cvIssue(['save', '--cv', 'sub/x'], shut);
  assert.deepEqual(
    [code, path, String(message).startsWith('mkdir of ')],
    ['SYSTEM_REFUSED', 'cv', true],
  );
  // a path the caller chose that the system refuses is the caller's to change
  assert.deepEqual((await cvIssue(['export', '--out', 'cvs/x.json'], shut)).slice(0, 2), [
    'PATH_REFUSED',
    'out',
  ]);
});

test('a read of a path field inside the handler stands at the field, and a dir names its label', async t => {
  const data = await cvData(t);
  assert.deepEqual(await cvIssue(['open', '--file', 'cvs/jane.json'], data), [
    'STORED_INVALID',
    'file',
    'The CV cvs/jane.json holds no JSON',
  ]);
  assert.deepEqual(await cvIssue(['open', '--file', 'cvs/sealed.json'], data), [
    'PATH_REFUSED',
    'file',
    'open of cvs/sealed.json failed with EACCES',
  ]);
  // a walked entry stands at the field of its directory and is named by its path alone
  const walked = await directory(t);
  await mkdir(join(walked, 'cvs'));
  await symlink('ok.json', join(walked, 'cvs', 'link.json'));
  assert.deepEqual(await cvIssue(['walk', '--directory', 'cvs'], walked), [
    'NOT_A_FILE',
    'directory',
    'cvs/link.json is a link, not a regular file',
  ]);
  assert.deepEqual(await cvIssue(['walk', '--directory', 'cvs/link.json'], walked), [
    'NOT_A_DIRECTORY',
    'directory',
    'The directory cvs/link.json is a link, not a directory',
  ]);
});

test('an issue at a root stands at its name, its message ending with the directory of the call', async t => {
  const empty = await directory(t);
  assert.deepEqual(await cvIssue(['first'], empty), [
    'NO_CV',
    'home',
    `The data directory holds no CV, in ${empty}`,
  ]);
  // a listed entry that no field names stands at the root, and the directory of a list too
  const data = await cvData(t);
  assert.deepEqual(await cvIssue(['first'], data), [
    'NOT_A_FILE',
    'home',
    `The CV cvs/directory.json is a directory, not a regular file, in ${data}`,
  ]);
  const flat = await directory(t);
  await writeFile(join(flat, 'cvs'), 'x');
  assert.deepEqual(await cvIssue(['first'], flat), [
    'NOT_A_DIRECTORY',
    'home',
    `cvs is a file, not a directory, in ${flat}`,
  ]);
  // the directory of the root itself, in its default location outside the test kit
  const home = await directory(t);
  await writeFile(join(home, '.homed'), 'x');
  const ran = await program(HOMED, ['count'], { home });
  const [issue] = answerIn(ran.stdout, z.unknown()).issues ?? [];
  assert.deepEqual(
    [issue?.code, issue?.path, issue?.message],
    [
      'NOT_A_DIRECTORY',
      'home',
      `the directory of the root home is a file, not a directory, in ${join(home, '.homed')}`,
    ],
  );
});

test('a root at an absolute fixed path is named without its .., and its use takes only what the start check takes', async t => {
  const top = await directory(t);
  await mkdir(join(top, 'core'));
  await mkdir(join(top, 'assets'));
  // written as from import.meta.dirname, since join() would take the .. out
  const assets = root('assets', `${top}/core/../assets`, { description: 'x', readOnly: true });
  const gone = root('gone', `${top}/core/../gone`, { description: 'x', readOnly: true });
  const shipped = (from: Root<true>) =>
    read({
      description: 'reads a file the tool ships',
      output: z.object({ text: z.string() }),
      run: async () => ({ text: await from.file('a.md', { at: from, label: 'file' }).text(100) }),
    });
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [assets, gone],
    commands: { missing: shipped(assets), lost: shipped(gone) },
  });
  const message = async (command: string) =>
    answerIn((await run(kit, [command])).stdout, z.unknown()).issues?.[0]?.message;
  assert.equal(
    await message('missing'),
    `The file a.md is not in the root assets, in ${top}/assets`,
  );
  // a second case: the root whose directory is not there
  assert.equal(
    await message('lost'),
    `the root gone lies at ${top}/gone, and no directory is there`,
  );
  // invoke runs no start check, so the use refuses what the start check refuses: a relative path,
  // which would name the working directory of the process, and a NUL, which would break the
  // system call
  for (const written of ['', 'missing/..', '.', `${top}/a\0b`]) {
    const loose = root('loose', written, { description: 'x', readOnly: true });
    const lost = shipped(loose);
    tool({ name: 'kit', version: '0', description: 'x', roots: [loose], commands: { lost } });
    const invoked = await lost.invoke({});
    assert.deepEqual(
      invoked.issues?.map(i => i.code),
      ['DECLARATION'],
      written,
    );
  }
});

test('a root at a file URL reads the directory it named when made, and a URL that names no path is DECLARATION, at startup and at its use', async t => {
  const top = await directory(t);
  await mkdir(join(top, 'assets'));
  await writeFile(join(top, 'assets', 'note.md'), 'tpl');
  const fixed = (name: string, from: URL) => root(name, from, { description: 'x', readOnly: true });
  const shipped = (from: Root<true>) =>
    read({
      description: 'reads a file the tool ships',
      output: z.object({ text: z.string() }),
      run: async () => ({
        text: await from.file('note.md', { at: from, label: 'file' }).text(100),
      }),
    });
  // written as from import.meta.url, in a file of the tool one directory below
  const written = new URL('../assets', pathToFileURL(join(top, 'core', 'tool.ts')));
  const assets = fixed('assets', written);
  const kit = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [assets],
    commands: { tpl: shipped(assets) },
  });
  // a later change of the author's URL moves no directory
  await mkdir(join(top, 'other'));
  await writeFile(join(top, 'other', 'note.md'), 'other');
  written.pathname = pathToFileURL(join(top, 'other')).pathname;
  assert.deepEqual(answerIn((await run(kit, ['tpl'])).stdout, z.unknown()).result, { text: 'tpl' });
  const web = fixed('web', new URL('https://example.com/assets'));
  // a second case: a file URL whose path holds an encoded slash names no path on any system
  const slashed = fixed('slashed', new URL('file:///assets%2Fnotes'));
  // a message repeats no user of a URL, nor a password, which withoutUser drops with it
  const secret = fixed('secret', new URL('https://ada@example.com/assets'));
  const idle = read({
    description: 'needs no root',
    output: z.object({ ok: z.boolean() }),
    run: () => ({ ok: true }),
  });
  const declared = tool({
    name: 'kit',
    version: '0',
    description: 'x',
    roots: [web, slashed, secret],
    commands: { idle },
  });
  const ran = await run(declared, ['idle']);
  const hint =
    'Stop and tell the person: the declaration of the tool is wrong where the message says';
  assert.deepEqual(
    [ran.exitCode, answerIn(ran.stdout, z.unknown()).issues?.map(i => [i.code, i.hint, i.message])],
    [
      2,
      [
        [
          'DECLARATION',
          hint,
          'the root web lies at "https://example.com/assets", a URL that names no path',
        ],
        [
          'DECLARATION',
          hint,
          'the root slashed lies at "file:///assets%2Fnotes", a URL that names no path',
        ],
        [
          'DECLARATION',
          hint,
          'the root secret lies at "https://***@example.com/assets", a URL that names no path',
        ],
      ],
    ],
  );
  // invoke runs no start check, so the URL reaches the use, which refuses it the same way, and
  // a NUL the URL encodes never reaches the system
  const nul = fixed('nul', new URL(`${pathToFileURL(top).href}/a%00b`));
  for (const from of [web, nul]) {
    const lost = shipped(from);
    tool({ name: 'kit', version: '0', description: 'x', roots: [from], commands: { lost } });
    const invoked = await lost.invoke({});
    assert.deepEqual(
      invoked.issues?.map(i => i.code),
      ['DECLARATION'],
      from.name,
    );
  }
});

test('root.file() and root.list() without label are a DECLARATION error at the call, and without at they stand at their root', async t => {
  const lone = read({
    description: 'x',
    output: z.object({ text: z.string() }),
    // @ts-expect-error a file names its label
    run: async () => ({ text: await cvHome.file('a.txt').text(10) }),
  });
  const listing = read({
    description: 'x',
    output: z.object({ cvs: z.number() }),
    // @ts-expect-error a list names the label of its entries
    run: async () => ({ cvs: (await cvHome.list('cvs', '.json', {})).length }),
  });
  type Named = Parameters<typeof cvHome.file>[1];
  const opened = (path: string, named: Named) =>
    read({
      description: 'x',
      output: z.object({ text: z.string() }),
      run: async () => ({ text: await cvHome.file(path, named).text(10) }),
    });
  const each = (named: Named) =>
    read({
      description: 'x',
      output: z.object({ texts: z.array(z.string()) }),
      run: async () => {
        const texts: string[] = [];
        for (const file of await cvHome.list('cvs', '.json', named)) {
          texts.push(await file.text(10));
        }
        return { texts };
      },
    });
  const bare = tool({
    name: 'bare',
    version: '0',
    description: 'x',
    roots: [cvHome],
    commands: {
      lone,
      listing,
      open: opened('missing.json', { label: 'note' }),
      'open-at': opened('missing.json', { at: cvHome, label: 'note' }),
      peek: opened('cvs', { label: 'note' }),
      'peek-at': opened('cvs', { at: cvHome, label: 'note' }),
      each: each({ label: 'note' }),
      'each-at': each({ at: cvHome, label: 'note' }),
    },
  });
  const home = await directory(t);
  // cvs is a directory, and so is the entry cvs/inner.json its list names
  await mkdir(join(home, 'cvs', 'inner.json'), { recursive: true });
  const env = { CVS_HOME: home };
  const answerOf = async (argv: string[]) =>
    answerIn((await run(bare, argv, { env })).stdout, z.unknown());
  const issueIn = async (command: string) => {
    const [issue] = (await answerOf([command])).issues ?? [];
    return [issue?.code, issue?.path, issue?.message];
  };
  assert.deepEqual(await issueIn('lone'), [
    'DECLARATION',
    undefined,
    'the file a.txt of the root home has no label',
  ]);
  assert.deepEqual(await issueIn('listing'), [
    'DECLARATION',
    undefined,
    'the list cvs of the root home has no label',
  ]);
  // a read that fails stands at the root without at, and answers the same issues as with
  // { at: home }: a missing file, a directory in place of the file, and an entry of a list that
  // is a directory
  for (const [command, code] of [
    ['open', 'FILE_NOT_FOUND'],
    ['peek', 'NOT_A_FILE'],
    ['each', 'NOT_A_FILE'],
  ]) {
    const without = (await answerOf([command])).issues;
    const placed = (await answerOf([`${command}-at`])).issues;
    assert.deepEqual(
      without?.map(issue => [issue.code, issue.path]),
      [[code, 'home']],
      command,
    );
    assert.deepEqual(without, placed, command);
  }
});

test('schema shows what each root holds and where it lies by default', async () => {
  const notes = root('notes', envDir('NOTES_HOME', '~/notes'), { description: 'holds the notes' });
  const shown = tool({
    name: 'shown',
    version: '0',
    description: 'x',
    roots: [cvHome, notes, module, work],
    commands: { plain: read({ description: 'x', output: z.object({}), run: () => ({}) }) },
  });
  const { result } = answerIn(
    (await run(shown, ['schema'])).stdout,
    z.object({ roots: z.unknown() }),
  );
  assert.deepEqual(result?.roots, [
    {
      root: 'home',
      description: 'holds the CVs',
      location: '~/.shown',
      variable: 'CVS_HOME',
      option: '--home',
    },
    {
      root: 'notes',
      description: 'holds the notes',
      location: '~/notes',
      variable: 'NOTES_HOME',
      option: '--notes',
    },
    {
      root: 'module',
      description: 'holds the files of the test',
      location: 'the nearest directory from the working directory up that holds go.mod',
    },
    { root: 'work', description: 'holds the files of the test', location: 'the working directory' },
  ]);
});

test('a system error of the directory of a list stands at the root, one inside a walk at the dir field', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'cvs'));
  // both directories are empty, so the removal of the scratch directory needs no right in them
  await chmod(join(data, 'cvs'), 0o000);
  // its path relative to the root, then the directory of the root, which adx writes
  assert.deepEqual(await cvIssue(['first'], data), [
    'SYSTEM_REFUSED',
    'home',
    `scandir of cvs failed with EACCES, in ${data}`,
  ]);
  const walked = await directory(t);
  await mkdir(join(walked, 'top', 'locked'), { recursive: true });
  await chmod(join(walked, 'top', 'locked'), 0o000);
  // the caller named the directory of the walk, so another one can help
  assert.deepEqual(await cvIssue(['walk', '--directory', 'top'], walked), [
    'PATH_REFUSED',
    'directory',
    'scandir of top/locked failed with EACCES',
  ]);
});

test('a root the call cannot find stands at the root, without its directory, whatever used it', async t => {
  const data = await directory(t);
  const gone = ['ROOT_NOT_FOUND', 'module', `no directory from ${data} up holds go.mod`];
  const ran = async (argv: string[]) => {
    const answer = answerIn((await run(cvs, argv, { cwd: data })).stdout, z.unknown());
    const [issue] = answer.issues ?? [];
    return [issue?.code, issue?.path, issue?.message, issue?.next[0]?.command];
  };
  assert.deepEqual(await ran(['mod-file']), [...gone, undefined]);
  assert.deepEqual(await ran(['mod-list']), [...gone, undefined]);
  assert.deepEqual(await ran(['mod-path', '--file', 'a.go']), [...gone, undefined]);
  // a file at a field with a source: no list step of the field attaches
  assert.deepEqual(await ran(['mod-at', '--cv', 'jane']), [...gone, undefined]);
  // an issue the tool raises at such a root keeps its message without a directory
  assert.deepEqual(await ran(['mod-none']), [
    'NO_MODULE',
    'module',
    'The module holds nothing',
    undefined,
  ]);
  // the directory of the root that is no directory stands at the root for a path field too
  const home = await directory(t);
  await writeFile(join(home, '.homed'), 'x');
  const shown = await program(HOMED, ['show', '--file', 'notes/a.md'], { home });
  const [issue] = answerIn(shown.stdout, z.unknown()).issues ?? [];
  assert.deepEqual(
    [issue?.code, issue?.path, issue?.message],
    [
      'NOT_A_DIRECTORY',
      'home',
      `the directory of the root home is a file, not a directory, in ${join(home, '.homed')}`,
    ],
  );
});

test('at stands at the root of the file or a field of the command, else DECLARATION, the file there or not', async t => {
  const data = await cvData(t);
  const misplaced = (where: string) =>
    `the file cvs/ok.json of the root home stands at ${where}, which is neither a field of the command nor its root`;
  const cases: [string[], string][] = [
    [['typo', '--cv', 'ok'], misplaced('the field cvv')],
    [['elsewhere', '--cv', 'ok'], misplaced('the root module')],
    [['astray', '--cv', 'ok'], misplaced('the root stray')],
  ];
  for (const [argv, message] of cases) {
    assert.deepEqual(
      await cvIssue(argv, data),
      ['DECLARATION', undefined, message],
      argv.join(' '),
    );
    // the same for a file that is not there: the place is checked before the read
    const missing = [argv[0] ?? '', '--cv', 'nobody'];
    const [code, path, said] = await cvIssue(missing, data);
    assert.deepEqual(
      [code, path, said],
      ['DECLARATION', undefined, message.replace('ok.json', 'nobody.json')],
    );
  }
  // a list checks its place at the call, so a list whose entries are never read checks it too,
  // with entries, with an empty directory, and through a source asked by an empty option
  const listed = (where: string) =>
    `the list cvs of the root home stands at ${where}, which is neither a field of the command nor its root`;
  const bare = await directory(t);
  await mkdir(join(bare, 'cvs'));
  for (const home of [data, bare]) {
    for (const [argv, message] of [
      [['count-typo'], listed('the field cvv')],
      [['count-elsewhere'], listed('the root module')],
      [['ask-typo', '--cv'], listed('the field cvv')],
    ] as const) {
      assert.deepEqual(
        await cvIssue([...argv], home),
        ['DECLARATION', undefined, message],
        argv.join(' '),
      );
    }
  }
  assert.deepEqual(await cvIssue(['stray-none'], data), [
    'DECLARATION',
    undefined,
    'the root stray is not in the roots of cvs',
  ]);
  assert.deepEqual(await cvIssue(['blank-at'], data), [
    'DECLARATION',
    undefined,
    'the file cvs/ok.json of the root home has an at that names no field or root',
  ]);
  assert.deepEqual(await cvIssue(['blank-label'], data), [
    'DECLARATION',
    undefined,
    'the file cvs/ok.json of the root home has no label',
  ]);
  assert.deepEqual(await cvIssue(['blank-both'], data), [
    'DECLARATION',
    undefined,
    'the file cvs/ok.json of the root home has an at that names no field or root, and no label',
  ]);
});
