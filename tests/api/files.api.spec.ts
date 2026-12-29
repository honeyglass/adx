import assert from 'node:assert/strict';
import { existsSync, mkdirSync, symlinkSync } from 'node:fs';
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { z } from 'zod';
import {
  code,
  effect,
  envDir,
  existing,
  id,
  inFile,
  marker,
  outFile,
  read,
  Refused,
  remote,
  root,
  tool,
  Written,
} from '@honeyglass/adx';
import { mock, run } from '@honeyglass/adx/test';
import { heard } from '../../dist/remote/index.js';
import { answerIn } from '../utils/answer.ts';
import { DEEP, past, REFUSED, TAKEN, TREE } from '../utils/foreign.ts';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the files of the test' });

const LIMIT = 4096;

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const Friend = z.object({ name: id(), lang: z.string() });

const taken = existing(async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(file => file.stem),
);

const add = effect({
  description: 'remembers a friend',
  input: Friend,
  values: { name: taken },
  example: { name: 'ada', lang: 'de' },
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
});

const keep = effect({
  description: 'remembers a friend once',
  input: Friend,
  values: { name: taken },
  example: { name: 'ada', lang: 'de' },
  replace: false,
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
});

const edit = effect({
  description: "changes a friend's language",
  input: Friend,
  values: { name: taken },
  example: { name: 'ada', lang: 'en' },
  replace: false,
  plan: {
    output: Written,
    run: ({ name, lang }, { files }) =>
      files.update(friendFile(name), LIMIT, old => JSON.stringify({ ...JSON.parse(old), lang })),
  },
});

const note = effect({
  description: 'adds a line to the notes',
  input: z.object({ line: z.string() }),
  example: { line: 'hi' },
  plan: {
    output: Written,
    run: ({ line }, { files }) =>
      files.update(
        home.file('notes.txt', { at: home, label: 'notes' }),
        LIMIT,
        old => `${old}${line}\n`,
      ),
  },
});

const exported = effect({
  description: 'writes the names for others to read',
  input: z.object({ file: outFile(home, { label: 'file' }), names: z.array(z.string()) }),
  example: { file: 'public/names.txt', names: ['ada'] },
  replace: 'always',
  plan: {
    output: Written,
    run: ({ file, names }, { files }) => files.write(file, names.join('\n'), { mode: 0o644 }),
  },
});

const pair = effect({
  description: 'writes two files',
  input: z.object({
    first: outFile(home, { label: 'file' }),
    second: outFile(home, { label: 'file' }),
  }),
  example: { first: 'a/one.txt', second: 'b/two.txt' },
  plan: {
    output: z.object({ first: Written, second: Written }),
    run: ({ first, second }, { files }) => ({
      first: files.write(first, 'one'),
      second: files.write(second, 'two'),
    }),
  },
});

const nothing = effect({
  description: 'writes nothing',
  plan: {
    output: z.object({ done: z.boolean() }),
    run: () => ({ done: true }),
  },
});

const touch = effect({
  description: 'changes nothing in the notes',
  replace: false,
  plan: {
    output: Written,
    run: (_, { files }) =>
      files.update(home.file('notes.txt', { at: home, label: 'notes' }), LIMIT, old => old),
  },
});

const twice = effect({
  description: 'writes one file twice',
  input: z.object({ first: z.string(), second: z.string() }),
  example: { first: 'a.txt', second: 'a.txt' },
  plan: {
    output: z.array(Written),
    run: ({ first, second }, { files }) => [
      files.write(home.file(first, { at: 'first', label: 'file' }), 'a'),
      files.write(home.file(second, { at: 'second', label: 'file' }), 'b'),
    ],
  },
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  commands: { friends: { add, keep, edit }, note, export: exported, pair, nothing, touch, twice },
});

async function directory(t: TestContext) {
  const made = await mkdtemp(join(tmpdir(), 'adx-files-'));
  t.after(() => rm(made, { recursive: true, force: true }));
  return made;
}

const call = (data: string, ...argv: string[]) => run(hello, argv, { env: { HELLO_HOME: data } });

const ADA = ['friends', 'add', '--name', 'ada', '--lang', 'de'];

const modeOf = async (path: string) => (await stat(path)).mode & 0o777;

test('a dry run answers the write and changes nothing; the real run writes it with mode 0600', async t => {
  const data = await directory(t);
  const dry = answerIn((await call(data, ...ADA, '--dry-run')).stdout, Written);
  assert.deepEqual(dry.result, { file: 'friends/ada.json', bytes: 26, replaces: false });
  assert.deepEqual(await readdir(data), []);
  const real = await call(data, ...ADA);
  assert.equal(real.exitCode, 0);
  assert.equal(answerIn(real.stdout, Written).code, 'APPLIED');
  const file = join(data, 'friends', 'ada.json');
  assert.equal(await readFile(file, 'utf8'), '{"name":"ada","lang":"de"}');
  assert.equal(await modeOf(file), 0o600);
  assert.equal(await modeOf(join(data, 'friends')), 0o700);
});

test('the same bytes again write nothing and need no --replace', async t => {
  const data = await directory(t);
  await call(data, ...ADA);
  const file = join(data, 'friends', 'ada.json');
  await chmod(file, 0o640);
  const again = answerIn((await call(data, ...ADA)).stdout, Written);
  assert.equal(again.code, 'APPLIED');
  assert.deepEqual(again.result, {
    file: 'friends/ada.json',
    bytes: 26,
    replaces: false,
    unchanged: true,
  });
  assert.equal(await modeOf(file), 0o640);
  const replaced = answerIn((await call(data, ...ADA, '--replace')).stdout, Written);
  assert.equal(replaced.result?.unchanged, true);
});

test('other bytes under a taken name are refused, and --replace replaces them', async t => {
  const data = await directory(t);
  await call(data, ...ADA);
  const file = join(data, 'friends', 'ada.json');
  await chmod(file, 0o640);
  const en = ['friends', 'add', '--name', 'ada', '--lang', 'en'];
  const refused = await call(data, ...en);
  const answer = answerIn(refused.stdout, z.unknown());
  assert.equal(refused.exitCode, 1);
  assert.deepEqual(
    [answer.action, answer.state, answer.issues[0]?.code, answer.issues[0]?.hint],
    ['fix', 'Nothing was changed.', 'ALREADY_EXISTS', 'add --replace to replace friends/ada.json'],
  );
  assert.equal(
    answer.issues[0]?.next[0]?.command,
    `hello friends add --name ada --lang en --home ${data} --replace --dry-run`,
  );
  const shown = answerIn((await call(data, ...en, '--replace', '--dry-run')).stdout, Written);
  assert.deepEqual(shown.result?.changes, { added: [], changed: ['lang'], removed: [], more: 0 });
  assert.equal(shown.result?.replaces, true);
  assert.equal(
    shown.next?.[0]?.command,
    `hello friends add --name ada --lang en --home ${data} --replace`,
  );
  assert.equal(await readFile(file, 'utf8'), '{"name":"ada","lang":"de"}');
  assert.equal((await call(data, ...en, '--replace')).exitCode, 0);
  assert.equal(await readFile(file, 'utf8'), '{"name":"ada","lang":"en"}');
  assert.equal(await modeOf(file), 0o640);
});

test('a command without --replace refuses a taken name with "pick another name"', async t => {
  const data = await directory(t);
  await call(data, ...ADA);
  const refused = await call(data, 'friends', 'keep', '--name', 'ada', '--lang', 'en');
  const issue = answerIn(refused.stdout, z.unknown()).issues[0];
  assert.deepEqual(
    [issue?.code, issue?.path, issue?.hint, issue?.next[0]?.command],
    [
      'ALREADY_EXISTS',
      'name',
      'pick another name',
      `hello friends keep --lang en --home ${data} --name`,
    ],
  );
  const option = await call(data, 'friends', 'keep', '--name', 'bob', '--lang', 'en', '--replace');
  assert.equal(answerIn(option.stdout, z.unknown()).issues[0]?.code, 'UNKNOWN_OPTION');
});

test("replace: 'always' replaces without the option, sets its given mode again and shows in schema", async t => {
  const data = await directory(t);
  const argv = ['export', '--file', 'public/names.txt', '--names', 'ada'];
  const first = answerIn((await call(data, ...argv)).stdout, Written);
  assert.equal(first.result?.replaces, false);
  const file = join(data, 'public', 'names.txt');
  assert.equal(await modeOf(file), 0o644);
  await chmod(file, 0o600);
  const second = answerIn((await call(data, ...argv, '--names', 'bob')).stdout, Written);
  assert.deepEqual(second.result?.changes, { added: ['bob'], changed: [], removed: [], more: 0 });
  assert.equal(await readFile(file, 'utf8'), 'ada\nbob');
  assert.equal(await modeOf(file), 0o644);
  const option = await call(data, ...argv, '--replace');
  assert.equal(answerIn(option.stdout, z.unknown()).issues[0]?.code, 'UNKNOWN_OPTION');
  const schema = answerIn(
    (await call(data, 'schema', 'export')).stdout,
    z.object({ replace: z.string() }),
  );
  assert.equal(schema.result?.replace, 'always');
});

test('the same bytes with a mode write nothing and set no mode', async t => {
  const data = await directory(t);
  const argv = ['export', '--file', 'public/names.txt', '--names', 'ada'];
  const first = answerIn((await call(data, ...argv)).stdout, Written);
  assert.deepEqual([first.code, first.state], ['APPLIED', 'Written: public/names.txt.']);
  const dry = answerIn((await call(data, ...argv, '--dry-run')).stdout, Written);
  assert.deepEqual(
    [dry.code, dry.state, dry.result?.unchanged],
    ['PLANNED', 'Nothing was changed.', true],
  );
  const file = join(data, 'public', 'names.txt');
  await chmod(file, 0o755);
  const again = answerIn((await call(data, ...argv)).stdout, Written);
  assert.deepEqual([again.code, again.state], ['APPLIED', 'Nothing was changed.']);
  assert.equal(again.result?.unchanged, true);
  assert.equal(await modeOf(file), 0o755);
});

test('--replace is refused when the plan stages no files.write', async t => {
  const data = await directory(t);
  await writeFile(join(data, 'notes.txt'), 'a\n');
  for (const argv of [
    ['nothing', '--replace'],
    ['note', '--line', 'b', '--replace'],
  ]) {
    const refused = answerIn((await call(data, ...argv)).stdout, z.unknown());
    assert.deepEqual(
      [refused.issues[0]?.code, refused.issues[0]?.path],
      ['UNKNOWN_OPTION', 'replace'],
    );
  }
  assert.equal(await readFile(join(data, 'notes.txt'), 'utf8'), 'a\n');
});

test('files.update changes a file, keeps its mode, and refuses a missing one', async t => {
  const data = await directory(t);
  const missing = await call(data, 'friends', 'edit', '--name', 'ada', '--lang', 'en');
  const issue = answerIn(missing.stdout, z.unknown());
  assert.deepEqual(
    [missing.exitCode, issue.action, issue.issues[0]?.code],
    [1, 'fix', 'FILE_NOT_FOUND'],
  );
  await writeFile(join(data, 'notes.txt'), 'a\n', { mode: 0o640 });
  const added = answerIn((await call(data, 'note', '--line', 'b')).stdout, Written);
  assert.deepEqual(added.result?.changes, { added: ['b'], changed: [], removed: [], more: 0 });
  assert.equal(await readFile(join(data, 'notes.txt'), 'utf8'), 'a\nb\n');
  assert.equal(await modeOf(join(data, 'notes.txt')), 0o640);
  await call(data, ...ADA);
  const same = answerIn(
    (await call(data, 'friends', 'edit', '--name', 'ada', '--lang', 'de')).stdout,
    Written,
  );
  assert.deepEqual(same.result, {
    file: 'friends/ada.json',
    bytes: 26,
    replaces: false,
    unchanged: true,
  });
});

test('changes name JSON paths and lines, at most 20 per list, and count the rest', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'friends'));
  const old = { name: 'ada', lang: 'de', langs: ['de'], gone: 1 };
  await writeFile(join(data, 'friends', 'ada.json'), JSON.stringify(old));
  const update = effect({
    description: 'updates ada',
    replace: false,
    plan: {
      output: Written,
      run: (_, { files }) =>
        files.update(home.file('friends/ada.json', { at: home, label: 'friend' }), LIMIT, () =>
          JSON.stringify({ name: 'ada', lang: 'en', langs: ['de', 'en'] }),
        ),
    },
  });
  const lines = effect({
    description: 'writes many lines',
    replace: 'always',
    plan: {
      output: Written,
      run: (_, { files }) =>
        files.write(
          home.file('lines.txt', { at: home, label: 'file' }),
          Array.from({ length: 25 }, (_, i) => `${i}`).join('\n'),
        ),
    },
  });
  const kit = tool({
    name: 'hello',
    version: '0',
    description: 'x',
    roots: [home],
    commands: { update, lines },
  });
  const changed = answerIn(
    (await run(kit, ['update'], { env: { HELLO_HOME: data } })).stdout,
    Written,
  );
  assert.deepEqual(changed.result?.changes, {
    added: ['langs.1'],
    changed: ['lang'],
    removed: ['gone'],
    more: 0,
  });
  await writeFile(join(data, 'lines.txt'), 'x');
  const many = answerIn((await run(kit, ['lines'], { env: { HELLO_HOME: data } })).stdout, Written);
  assert.deepEqual(
    [many.result?.changes?.added.length, many.result?.changes?.removed, many.result?.changes?.more],
    [20, ['x'], 5],
  );
});

test('every staged file is written, or none: a failed write leaves nothing', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'b'));
  await chmod(join(data, 'b'), 0o500);
  const pair = ['pair', '--first', 'a/one.txt', '--second', 'b/two.txt'];
  const failed = await call(data, ...pair);
  const answer = answerIn(failed.stdout, z.unknown());
  assert.deepEqual(
    [failed.exitCode, answer.action, answer.issues[0]?.code, answer.state],
    [1, 'fix', 'PATH_REFUSED', 'Nothing was changed. The temporary files were removed.'],
  );
  assert.deepEqual(
    [answer.issues[0]?.path, answer.issues[0]?.message],
    ['second', 'open of b/two.txt failed with EACCES'],
  );
  assert.deepEqual(await readdir(data), ['b']);
  await chmod(join(data, 'b'), 0o700);
  assert.equal((await call(data, ...pair)).exitCode, 0);
  assert.deepEqual(
    [await readdir(join(data, 'a')), await readdir(join(data, 'b'))],
    [['one.txt'], ['two.txt']],
  );
});

test('a plan that writes a link and the file it leads to writes two places: the link is replaced', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'a'));
  await writeFile(join(data, 'a', 'real.txt'), 'real');
  await symlink('real.txt', join(data, 'a', 'link.txt'));
  const pairs = ['pair', '--first', 'a/link.txt', '--second', 'a/real.txt', '--replace'];
  assert.equal((await call(data, ...pairs)).exitCode, 0);
  assert.equal((await lstat(join(data, 'a', 'link.txt'))).isFile(), true);
  assert.deepEqual(
    [
      await readFile(join(data, 'a', 'link.txt'), 'utf8'),
      await readFile(join(data, 'a', 'real.txt'), 'utf8'),
    ],
    ['one', 'two'],
  );
});

test('a link that stands at the place of a directory by the commit is never taken as the directory', async t => {
  const data = await directory(t);
  const outside = await directory(t);
  const racy = effect({
    description: 'writes a file while a link appears at its directory',
    plan: {
      output: Written,
      run: (_, { files }) => {
        const written = files.write(home.file('late/x.txt', { at: home, label: 'file' }), 'x');
        mkdirSync(join(outside, 'newdir'));
        symlinkSync(join(outside, 'newdir'), join(data, 'late'));
        return written;
      },
    },
  });
  const kit = tool({
    name: 'hello',
    version: '0',
    description: 'x',
    roots: [home],
    commands: { racy },
  });
  const ran = await run(kit, ['racy'], { env: { HELLO_HOME: data } });
  const answer = answerIn(ran.stdout, z.unknown());
  assert.deepEqual(
    [ran.exitCode, answer.action, answer.issues[0]?.code],
    [1, 'ask', 'SYSTEM_REFUSED'],
  );
  assert.deepEqual(await readdir(join(outside, 'newdir')), []);
});

test('a rename that fails after the first names the files moved in and those not', async t => {
  const data = await directory(t);
  const failed = await call(data, 'pair', '--first', 'x/a/b', '--second', 'x/a');
  const answer = answerIn(failed.stdout, z.unknown());
  assert.deepEqual(
    [answer.action, answer.state],
    ['ask', 'Moved in: x/a/b. Not moved: x/a. The temporary file was removed.'],
  );
  assert.match(answer.issues[0]?.message ?? '', /^rename of x\/a failed with E[A-Z]+$/);
  assert.deepEqual(await readdir(join(data, 'x', 'a')), ['b']);
});

test('a plan that writes one file twice is a DECLARATION error, also by a name the file system folds', async t => {
  const probe = await directory(t);
  await writeFile(join(probe, 'Probe'), '');
  const foldsCase = existsSync(join(probe, 'probe'));
  const cased = [
    ['Notes.txt', 'notes.txt'],
    ['Old/a.txt', 'old/a.txt'],
  ];
  const pairs = [
    ['a.txt', 'a.txt'],
    ['x/../a.txt', 'a.txt'],
    ['caf\u00e9.txt', 'cafe\u0301.txt'],
    ...(foldsCase ? cased : []),
  ];
  for (const [first = '', second = ''] of pairs) {
    for (const existing of [false, true]) {
      const data = await directory(t);
      if (existing) await mkdir(join(data, second, '..'), { recursive: true });
      if (existing) await writeFile(join(data, second), 'old');
      const replace = existing ? ['--replace'] : [];
      const ran = await call(data, 'twice', '--first', first, '--second', second, ...replace);
      assert.deepEqual(
        [ran.exitCode, answerIn(ran.stdout, z.unknown()).issues[0]?.code],
        [2, 'DECLARATION'],
        `${first} ${second} ${existing}`,
      );
      assert.deepEqual(await readdir(data), existing ? [second.split('/')[0]] : []);
    }
  }
  if (foldsCase) return;
  const data = await directory(t);
  const ran = await call(data, 'twice', '--first', 'Notes.txt', '--second', 'notes.txt');
  assert.deepEqual([ran.exitCode, (await readdir(data)).sort()], [0, ['Notes.txt', 'notes.txt']]);
});

test('an update keeps a byte order mark and refuses bytes that are no UTF-8', async t => {
  const data = await directory(t);
  const notes = join(data, 'notes.txt');
  await writeFile(notes, '\ufeffa\n');
  const kept = answerIn((await call(data, 'touch')).stdout, Written);
  assert.equal(kept.result?.unchanged, true);
  assert.equal(await readFile(notes, 'utf8'), '\ufeffa\n');
  await writeFile(notes, Uint8Array.of(0x61, 0xff));
  const refused = answerIn((await call(data, 'touch')).stdout, z.unknown());
  assert.deepEqual([refused.action, refused.issues[0]?.code], ['ask', 'STORED_INVALID']);
  assert.deepEqual([...(await readFile(notes))], [0x61, 0xff]);
});

test('a stored file past the limit of the tool is STORED_INVALID, for the person', async t => {
  const data = await directory(t);
  await writeFile(join(data, 'notes.txt'), 'a'.repeat(LIMIT + 1));
  const refused = answerIn((await call(data, 'note', '--line', 'b')).stdout, z.unknown());
  assert.deepEqual([refused.action, refused.issues[0]?.code], ['ask', 'STORED_INVALID']);
});

test('a file that fits no option of a union fails its schema where the nearest option fails', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'friends'));
  await writeFile(join(data, 'friends', 'ada.json'), '{"pick":{"a":5}}');
  const Pick = z.object({ pick: z.union([z.object({ a: z.string() }), z.number()]) });
  const show = read({
    description: 'shows the pick of a friend',
    input: z.object({ name: z.string() }),
    example: { name: 'ada' },
    output: Pick,
    run: ({ name }) => friendFile(name).json(LIMIT, Pick),
  });
  const picker = tool({
    name: 'picker',
    version: '0.1.0',
    description: 'picks',
    roots: [home],
    commands: { show },
  });
  const ran = await run(picker, ['show', '--name', 'ada'], { env: { HELLO_HOME: data } });
  assert.deepEqual(
    answerIn(ran.stdout, z.unknown()).issues.map(i => [i.code, i.path, i.message]),
    [
      [
        'STORED_INVALID',
        'name',
        'The friend friends/ada.json fails its schema at pick.a: Invalid input: expected string, received number',
      ],
    ],
  );
});

test('a link at the target of a write is ALREADY_EXISTS, and --replace replaces the link, never what it leads to', async t => {
  const outside = await directory(t);
  await writeFile(join(outside, 'kept'), 'kept', { mode: 0o640 });
  const leads: [string, string | undefined][] = [
    ['real.json', '{"name":"ada","lang":"de"}'],
    ['other.json', 'other'],
    ['missing.json', undefined],
    ['ada.json', undefined],
    [join(outside, 'kept'), undefined],
  ];
  for (const [to, bytes] of leads) {
    const data = await directory(t);
    await mkdir(join(data, 'friends'));
    const inside = join(data, 'friends', to);
    if (bytes !== undefined) await writeFile(inside, bytes, { mode: 0o640 });
    const link = join(data, 'friends', 'ada.json');
    await symlink(to, link);
    const refused = answerIn((await call(data, ...ADA)).stdout, z.unknown());
    assert.deepEqual([refused.action, refused.issues[0]?.code], ['fix', 'ALREADY_EXISTS'], to);
    const dry = answerIn((await call(data, ...ADA, '--replace', '--dry-run')).stdout, Written);
    assert.deepEqual([dry.result?.replaces, (await lstat(link)).isSymbolicLink()], [true, true]);
    assert.deepEqual(dry.result?.changes, {
      added: [],
      changed: ['friends/ada.json'],
      removed: [],
      more: 0,
    });
    assert.equal((await call(data, ...ADA, '--replace')).exitCode, 0, to);
    assert.equal((await lstat(link)).isFile(), true);
    assert.equal(await readFile(link, 'utf8'), '{"name":"ada","lang":"de"}');
    assert.equal(await modeOf(link), 0o600);
    if (bytes === undefined) continue;
    assert.deepEqual([await readFile(inside, 'utf8'), await modeOf(inside)], [bytes, 0o640]);
  }
  assert.equal(await readFile(join(outside, 'kept'), 'utf8'), 'kept');
  assert.equal(await modeOf(join(outside, 'kept')), 0o640);
});

test('a command that replaces always replaces a link at its target, and leaves what it leads to', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'public'));
  await writeFile(join(data, 'real.txt'), 'real');
  await symlink('../real.txt', join(data, 'public', 'names.txt'));
  const ran = await call(
    data,
    'export',
    '--file',
    'public/names.txt',
    '--input',
    '{"names":["ada"]}',
  );
  assert.equal(ran.exitCode, 0);
  assert.equal((await lstat(join(data, 'public', 'names.txt'))).isFile(), true);
  assert.equal(await readFile(join(data, 'real.txt'), 'utf8'), 'real');
});

test('an update at a link is NOT_A_FILE, and the link and what it leads to stay', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'friends'));
  const real = join(data, 'friends', 'real.json');
  await writeFile(real, '{"name":"ada","lang":"de"}');
  await symlink('real.json', join(data, 'friends', 'ada.json'));
  const edited = answerIn(
    (await call(data, 'friends', 'edit', '--name', 'ada', '--lang', 'en')).stdout,
    z.unknown(),
  );
  assert.deepEqual([edited.action, edited.issues[0]?.code], ['fix', 'NOT_A_FILE']);
  assert.equal((await lstat(join(data, 'friends', 'ada.json'))).isSymbolicLink(), true);
  assert.equal(await readFile(real, 'utf8'), '{"name":"ada","lang":"de"}');
});

test('invoke takes the seed and the variables, and replace in its input', async () => {
  const seed = await mkdtemp(join(tmpdir(), 'adx-seed-'));
  await mkdir(join(seed, 'friends'));
  await writeFile(join(seed, 'friends', 'ada.json'), '{"name":"ada","lang":"de"}');
  const friend = { name: 'ada', lang: 'en' };
  const refused = await add.invoke(friend, { seed: { home: seed } });
  const replaced = await add.invoke({ ...friend, replace: true }, { seed: { home: seed } });
  const created = await add.invoke({ name: 'bob', lang: 'en' }, { seed: { home: seed } });
  await rm(seed, { recursive: true });
  assert.equal(refused.issues[0]?.code, 'ALREADY_EXISTS');
  assert.equal(Written.parse(replaced.result).replaces, true);
  assert.equal(Written.parse(created.result).replaces, false);
});

const module = root('module', marker('nothere.mod'), { description: 'holds the module' });
const stray = root('stray', envDir('STRAY_HOME'), { description: 'holds nothing' });
const gather = read({
  description: 'reads the notes the caller names',
  input: z.object({
    notes: z.array(inFile(home, { label: 'note' })).default([]),
    sums: z.array(inFile(module, { label: 'sum' })).default([]),
    stray: inFile(stray, { label: 'stray file' }).optional(),
  }),
  example: { notes: ['a.txt'] },
  output: z.object({ texts: z.array(z.string()) }),
  run: async ({ notes }) => ({ texts: await Promise.all(notes.map(note => note.text(LIMIT))) }),
});
const notes = tool({
  name: 'notes',
  version: '0',
  description: 'reads notes',
  roots: [home, module],
  commands: { gather },
});

test('every path issue of a call stands in one answer, one the system refuses too', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'locked'));
  await writeFile(join(data, 'locked', 'x.txt'), 'x');
  await symlink('missing.txt', join(data, 'link.txt'));
  await chmod(join(data, 'locked'), 0o000);
  const argv = ['gather', '--notes', 'missing.txt', '--notes', 'locked/x.txt'];
  const ran = await run(notes, [...argv, '--notes', 'link.txt'], { env: { HELLO_HOME: data } });
  await chmod(join(data, 'locked'), 0o700);
  const answer = answerIn(ran.stdout, z.unknown());
  assert.deepEqual(
    [ran.exitCode, answer.action, answer.issues.map(i => [i.code, i.path])],
    [
      1,
      'fix',
      [
        ['FILE_NOT_FOUND', 'notes.0'],
        ['PATH_REFUSED', 'notes.1'],
        ['NOT_A_FILE', 'notes.2'],
      ],
    ],
  );
  const sums = ['gather', '--sums', 'a.sum', '--sums', 'b.sum', '--notes', 'missing.txt'];
  const rooted = await run(notes, sums, { env: { HELLO_HOME: data } });
  assert.deepEqual(
    answerIn(rooted.stdout, z.unknown()).issues.map(i => [i.code, i.path]),
    [
      ['FILE_NOT_FOUND', 'notes.0'],
      ['ROOT_NOT_FOUND', 'module'],
    ],
  );
  const strayed = await run(notes, ['gather', '--notes', 'missing.txt', '--stray', 'a.txt'], {
    env: { HELLO_HOME: data },
  });
  const bug = answerIn(strayed.stdout, z.unknown());
  assert.deepEqual(
    [strayed.exitCode, bug.action, bug.issues.map(i => [i.code, i.path])],
    [2, 'bug', [['DECLARATION', undefined]]],
  );
});

test('a refusal of kind bug out of a use of a file or of a remote file stays a bug, whatever its first issue', async t => {
  const wrong = code('WRONG_NOTE', 'fix', 'Fix the note');
  const broke = () => {
    const refusal = { kind: 'bug' as const, step: 'x', reason: 'broke', next: 'tell the person' };
    return new Refused(refusal, [wrong.issue('a fix issue first')]);
  };
  const web = remote('web', { label: 'the web', public: true });
  const broken = effect({
    description: 'breaks in the change of a note',
    input: z.object({ file: inFile(home, { label: 'note' }) }),
    example: { file: 'a.txt' },
    replace: false,
    plan: {
      output: Written,
      run: ({ file }, { files }) =>
        files.update(file, LIMIT, () => {
          throw broke();
        }),
    },
  });
  const fetch = read({
    description: 'reads a page the caller names',
    input: z.object({ page: inFile(home, { label: 'page', remote: web }) }),
    example: { page: 'a.txt' },
    output: z.object({ text: z.string() }),
    run: async ({ page }) => ({ text: await page.text(LIMIT) }),
  });
  const breaking = tool({
    name: 'breaking',
    version: '0',
    description: 'x',
    roots: [home],
    remotes: [web],
    commands: { broken, fetch },
  });
  const data = await directory(t);
  await writeFile(join(data, 'a.txt'), 'x');
  const env = { HELLO_HOME: data };
  const answered = async (argv: string[], options = {}) => {
    const ran = await run(breaking, argv, { env, ...options });
    const answer = answerIn(ran.stdout, z.unknown());
    return [ran.exitCode, answer.action, answer.issues.map(i => [i.code, i.path])];
  };
  assert.deepEqual(await answered(['broken', '--file', 'a.txt']), [
    2,
    'bug',
    [['WRONG_NOTE', 'file']],
  ]);
  const page = 'https://jobs.example.com/1';
  const failing = heard(mock(web, { [`GET ${page}`]: 'x' }), () => {
    throw broke();
  });
  assert.deepEqual(await answered(['fetch', '--page', page], { mocks: [failing] }), [
    2,
    'bug',
    [['WRONG_NOTE', undefined]],
  ]);
});

test('a refusal out of a use of a file answers as the same refusal thrown directly, a fix with a bug issue too', async t => {
  const broken = code('BROKEN_NOTE', 'bug', 'Tell the person that the note tool broke');
  const fixed = () => {
    const refusal = { kind: 'fix' as const, step: 'x', reason: 'fix it', next: 'fix the note' };
    return new Refused(refusal, [broken.issue('a bug issue first')]);
  };
  const thrown = effect({
    description: 'refuses in its plan',
    input: z.object({ file: inFile(home, { label: 'note' }) }),
    example: { file: 'a.txt' },
    replace: false,
    plan: {
      output: z.object({}),
      run: () => {
        throw fixed();
      },
    },
  });
  const changed = effect({
    description: 'refuses in the change of a note',
    input: z.object({ file: inFile(home, { label: 'note' }) }),
    example: { file: 'a.txt' },
    replace: false,
    plan: {
      output: Written,
      run: ({ file }, { files }) =>
        files.update(file, LIMIT, () => {
          throw fixed();
        }),
    },
  });
  const refusing = tool({
    name: 'refusing',
    version: '0',
    description: 'x',
    roots: [home],
    commands: { thrown, changed },
  });
  const data = await directory(t);
  await writeFile(join(data, 'a.txt'), 'x');
  const answered = async (command: string) => {
    const ran = await run(refusing, [command, '--file', 'a.txt'], { env: { HELLO_HOME: data } });
    const answer = answerIn(ran.stdout, z.unknown());
    return [ran.exitCode, answer.action, answer.issues.map(i => [i.code, i.path])];
  };
  const expected = [1, 'fix', [['BROKEN_NOTE', undefined]]];
  assert.deepEqual([await answered('thrown'), await answered('changed')], [expected, expected]);
});

async function jsonThrough(data: string, schema: unknown) {
  const show = read({
    description: 'shows a friend',
    input: z.object({ name: z.string() }),
    example: { name: 'ada' },
    output: z.unknown(),
    run: ({ name }) => friendFile(name).json(LIMIT, past(schema)),
  });
  const showing = tool({
    name: 'showing',
    version: '0.1.0',
    description: 'shows',
    roots: [home],
    commands: { show },
  });
  const ran = await run(showing, ['show', '--name', 'ada'], { env: { HELLO_HOME: data } });
  return { exitCode: ran.exitCode, ...answerIn(ran.stdout, z.unknown()) };
}

test('json refuses a schema of another version of zod before it opens the file', async t => {
  const missing = await directory(t);
  for (const { what, schema, said } of REFUSED) {
    const answer = await jsonThrough(missing, schema());
    assert.deepEqual(
      [answer.exitCode, answer.action, answer.issues.map(i => [i.code, i.message]), answer.state],
      [
        2,
        'bug',
        [['DECLARATION', `the json of a file takes ${said('')}`]],
        'The call stopped at an error; what it changed before is not known.',
      ],
      what,
    );
  }
});

test('json takes a schema with an end, one that names itself too', async t => {
  const data = await directory(t);
  await mkdir(join(data, 'friends'));
  await writeFile(join(data, 'friends', 'ada.json'), JSON.stringify(TREE));
  for (const { what, schema } of [...TAKEN, { what: '9000 parts deep', schema: DEEP }])
    assert.deepEqual((await jsonThrough(data, schema)).result, TREE, what);
});
