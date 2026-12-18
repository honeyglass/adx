import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { z } from 'zod';
import { trySync$ } from '@honeyglass/utils/ts';
import {
  dir,
  effect,
  envDir,
  issueAnswer,
  read,
  Refused,
  root,
  stored,
  tool,
  Written,
} from '@honeyglass/adx';
import type { Stored } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const FriendV1 = z.object({ name: z.string(), lang: z.string() });
const FriendV2 = z.object({ name: z.string(), langs: z.array(z.string()) });
const FriendV3 = z.object({ name: z.string(), langs: z.array(z.string()), nick: z.string() });

const Friend = stored('friend', 2, FriendV2).migrate(1, FriendV1, old => ({
  name: old.name,
  langs: [old.lang],
}));

const Friend3 = stored('friend', 3, FriendV3)
  .migrate(2, FriendV2, old => ({ ...old, nick: old.name }))
  .migrate(1, FriendV1, old => ({ name: old.name, langs: [old.lang] }));

// Version 2 was a beta that no release kept, so no step names it.
const Note = stored('note', 3, z.object({ text: z.string() })).migrate(
  1,
  z.object({ line: z.string() }),
  old => ({ text: old.line }),
);

/** The kind and the codes of the refusal a parse throws; the test fails when it throws none. */
function refusalOf(parse: () => unknown) {
  const { error } = trySync$(parse);
  assert.ok(error instanceof Refused, `no refusal: ${error}`);
  return [error.kind, error.issues.map(issue => issue.code)];
}

test('stringify writes the version of the kind before the fields, over a field version of the value', () => {
  assert.deepEqual([Friend.name, Friend.version], ['friend', 2]);
  assert.equal(
    Friend.stringify({ name: 'ada', langs: ['de', 'eo'] }),
    '{"version":2,"name":"ada","langs":["de","eo"]}',
  );
  const carried = { name: 'ada', langs: ['de'], version: 9 };
  assert.equal(Friend.stringify(carried), '{"version":2,"name":"ada","langs":["de"]}');
});

test('parse reads the current version, and a text without a number as version 1', () => {
  const ada = { name: 'ada', langs: ['de'] };
  assert.deepEqual(Friend.parse('{"version":2,"name":"ada","langs":["de"]}'), ada);
  assert.deepEqual(Friend.parse('{"version":1,"name":"ada","lang":"de"}'), ada);
  assert.deepEqual(Friend.parse('{"name":"ada","lang":"de"}'), ada);
});

test('an older version is converted one step after the other up to the current one', () => {
  assert.deepEqual(Friend3.parse('{"name":"ada","lang":"de"}'), {
    name: 'ada',
    langs: ['de'],
    nick: 'ada',
  });
  assert.deepEqual(Friend3.parse('{"version":2,"name":"ada","langs":["de","eo"]}'), {
    name: 'ada',
    langs: ['de', 'eo'],
    nick: 'ada',
  });
  assert.deepEqual(Note.parse('{"line":"hi"}'), { text: 'hi' });
});

test('a newer version is refused with NEWER_VERSION, for the person, whatever its size', () => {
  for (const version of ['3', '1e300', '9007199254740993'])
    assert.deepEqual(
      refusalOf(() => Friend.parse(`{"version":${version},"name":"ada","langs":["de"]}`)),
      ['ask', ['NEWER_VERSION']],
      version,
    );
});

test('a text adx cannot read as a version of its kind is STORED_INVALID, for the person', () => {
  const texts: [string, () => unknown][] = [
    ['no JSON', () => Friend.parse('{"name":')],
    ['the current version with a field missing', () => Friend.parse('{"version":2,"name":"ada"}')],
    ['an older version with a field missing', () => Friend.parse('{"name":"ada"}')],
    ['a number as a string', () => Friend.parse('{"version":"2","name":"ada","langs":[]}')],
    ['a newer number as a string', () => Friend.parse('{"version":"3","name":"ada","langs":[]}')],
    ['the number 0', () => Friend.parse('{"version":0,"name":"ada","langs":[]}')],
    ['a number that is no whole number', () => Friend.parse('{"version":1.5,"name":"ada"}')],
    ['a list', () => Friend.parse('[]')],
    ['a version the kind does not declare', () => Note.parse('{"version":2,"text":"hi"}')],
  ];
  for (const [what, parse] of texts)
    assert.deepEqual(refusalOf(parse), ['ask', ['STORED_INVALID']], what);
  // a value that fits no option of a union fails where the nearest option fails
  const Pick = z.object({ pick: z.union([z.object({ a: z.string() }), z.number()]) });
  const { error } = trySync$(() => stored('pick', 1, Pick).parse('{"pick":{"a":5}}'));
  assert.ok(error instanceof Refused, `no refusal: ${error}`);
  assert.deepEqual(
    error.issues.map(issue => issueAnswer(issue).message),
    [
      'a stored pick of version 1 fails its schema at pick.a: Invalid input: expected string, received number',
    ],
  );
});

test('a step up that answers no item of the current version is a bug of the tool, DECLARATION', () => {
  const Named = stored('friend', 2, z.object({ name: z.string().min(1) })).migrate(
    1,
    z.object({ nick: z.string() }),
    () => ({ name: '' }),
  );
  assert.deepEqual(
    refusalOf(() => Named.parse('{"nick":"ada"}')),
    ['bug', ['DECLARATION']],
  );
});

// A command stands in one tool only, so each tool gets its own.
const answerOf = async (kind: Stored<unknown, never>) => {
  const show = read({
    description: 'shows ada',
    output: z.object({ ok: z.boolean() }),
    run: () => ({ ok: true }),
  });
  const hello = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    stored: [kind],
    commands: { show },
  });
  const { exitCode, stdout } = await run(hello, ['show']);
  const answer = answerIn(stdout, z.unknown());
  return [exitCode, answer.action, answer.issues?.map(issue => issue.code)];
};

test('a listed kind whose numbers do not run from the newest down, or whose schema has a version, is a DECLARATION error', async () => {
  const kinds = [
    stored('friend', 2, FriendV2.extend({ version: z.string() })),
    stored('friend', 2, FriendV2).migrate(1, FriendV1.extend({ version: z.number() }), old => ({
      name: old.name,
      langs: [old.lang],
    })),
    stored('friend', 2, FriendV2).migrate(2, FriendV1, old => ({ name: old.name, langs: [] })),
    stored('friend', 2, FriendV2).migrate(3, FriendV1, old => ({ name: old.name, langs: [] })),
    stored('friend', 0, FriendV2),
    stored('friend', 2.5, FriendV2),
  ];
  for (const kind of kinds) assert.deepEqual(await answerOf(kind), [2, 'bug', ['DECLARATION']]);
  assert.deepEqual(await answerOf(Friend), [0, 'none', []]);
});

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the files of the test' });
const LIMIT = 4096;
const ada = home.file('friends/ada.json', { at: home, label: 'friend' });

const Broken = stored('friend', 2, FriendV2).migrate(1, FriendV1, () => {
  throw new TypeError('the step up has a bug');
});

const show = read({
  description: 'shows ada',
  output: FriendV2,
  run: () => ada.json(LIMIT, Friend),
});
const learn = effect({
  description: 'teaches ada Esperanto',
  replace: false,
  plan: {
    output: Written,
    run: (_, { files }) =>
      files.update(ada, LIMIT, old => {
        const friend = Friend.parse(old);
        return Friend.stringify({ ...friend, langs: [...friend.langs, 'eo'] });
      }),
  },
});
const broken = read({
  description: 'shows ada by a broken step',
  output: FriendV2,
  run: () => ada.json(LIMIT, Broken),
});
// A walked entry has no word of its own, so a refusal names it as a file of its kind.
const each = read({
  description: 'shows every friend of a directory',
  input: z.object({ directory: dir(home, { label: 'directory' }) }),
  example: { directory: 'friends' },
  output: z.object({ friends: z.array(z.unknown()) }),
  run: async ({ directory }) => {
    const friends: unknown[] = [];
    for await (const file of directory.walk('.json')) friends.push(await file.json(LIMIT, Friend));
    return { friends };
  },
});
const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  stored: [Friend, Broken],
  commands: { show, learn, broken, each },
});

/** A data directory whose friend ada holds the text. */
async function holding(t: TestContext, text: string) {
  const data = await mkdtemp(join(tmpdir(), 'adx-stored-'));
  t.after(() => rm(data, { recursive: true, force: true }));
  await mkdir(join(data, 'friends'));
  await writeFile(join(data, 'friends', 'ada.json'), text);
  return data;
}

const called = async (data: string, command: string) => {
  const { exitCode, stdout } = await run(hello, [command], { env: { HELLO_HOME: data } });
  const answer = answerIn(stdout, z.unknown());
  const [issue] = answer.issues ?? [];
  return [exitCode, answer.action, issue?.code, issue?.message.includes('friends/ada.json')];
};

test('a stored file adx cannot read is refused with its path, through file.json and files.update', async t => {
  const texts: [string, string][] = [
    ['{"version":3,"name":"ada","langs":[]}', 'NEWER_VERSION'],
    ['{"version":2,"name":"ada"}', 'STORED_INVALID'],
  ];
  for (const [text, code] of texts) {
    const data = await holding(t, text);
    for (const command of ['show', 'learn'])
      assert.deepEqual(await called(data, command), [1, 'ask', code, true], `${command} ${code}`);
  }
  // a file with a word is named by it, one without by its kind
  const newer = await holding(t, '{"version":3,"name":"ada","langs":[]}');
  const said = async (argv: string[]) => {
    const { stdout } = await run(hello, argv, { env: { HELLO_HOME: newer } });
    return answerIn(stdout, z.unknown()).issues?.[0]?.message;
  };
  assert.equal(
    await said(['show']),
    `The friend friends/ada.json is of version 3, and the tool reads version 2 at most, in ${newer}`,
  );
  assert.equal(
    await said(['each', '--directory', 'friends']),
    'the friend file friends/ada.json is of version 3, and the tool reads version 2 at most',
  );
});

test('a kind left out of stored is refused at the call, through file.json, parse and stringify, as a DECLARATION bug', async t => {
  const peek = read({
    description: 'peeks at ada',
    output: FriendV2,
    run: () => ada.json(LIMIT, Friend),
  });
  const reread = read({
    description: 'parses ada',
    output: FriendV2,
    run: () => Friend.parse('{"name":"ada","lang":"de"}'),
  });
  const ada2 = { name: 'ada', langs: ['eo'] };
  const save = effect({
    description: 'saves ada',
    replace: false,
    plan: {
      output: Written,
      run: (_, { files }) => files.write(ada, Friend.stringify(ada2)),
    },
  });
  const swap = effect({
    description: 'swaps ada',
    replace: false,
    plan: {
      output: Written,
      run: (_, { files }) => files.update(ada, LIMIT, () => Friend.stringify(ada2)),
    },
  });
  const forgetful = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    roots: [home],
    commands: { peek, reread, save, swap },
  });
  const data = await holding(t, '{"name":"ada","lang":"de"}');
  for (const [command, use] of [
    ['peek', 'reads'],
    ['reread', 'reads'],
    ['swap', 'writes'],
  ]) {
    const { exitCode, stdout } = await run(forgetful, [command], { env: { HELLO_HOME: data } });
    const answer = answerIn(stdout, z.unknown());
    const codes = answer.issues?.map(issue => issue.code);
    assert.deepEqual([exitCode, answer.action, codes], [2, 'bug', ['DECLARATION']], command);
    const said = `hello ${use} the stored kind friend, and does not list it in stored`;
    assert.equal(answer.issues?.[0]?.message, said, command);
  }
  // the listing is checked before the read, so a missing file does not hide it
  const empty = await mkdtemp(join(tmpdir(), 'adx-stored-'));
  t.after(() => rm(empty, { recursive: true, force: true }));
  const missing = answerIn(
    (await run(forgetful, ['peek'], { env: { HELLO_HOME: empty } })).stdout,
    z.unknown(),
  );
  assert.deepEqual(
    missing.issues?.map(issue => issue.code),
    ['DECLARATION'],
  );
  // a stringify that is refused writes nothing, neither a new file nor over an old one
  const saving = await run(forgetful, ['save'], { env: { HELLO_HOME: empty } });
  const saved = answerIn(saving.stdout, z.unknown());
  assert.deepEqual(
    [saving.exitCode, saved.action, saved.issues?.map(issue => [issue.code, issue.message])],
    [
      2,
      'bug',
      [['DECLARATION', 'hello writes the stored kind friend, and does not list it in stored']],
    ],
  );
  assert.deepEqual(await readdir(empty), []);
  assert.equal(
    await readFile(join(data, 'friends', 'ada.json'), 'utf8'),
    '{"name":"ada","lang":"de"}',
  );
  // the tool starts, since adx cannot see at startup which kinds a handler reads or writes
  assert.equal((await run(forgetful, [], { env: { HELLO_HOME: data } })).exitCode, 0);
  // a tool that lists the kind stringifies it in a call
  const learned = await run(hello, ['learn'], { env: { HELLO_HOME: data } });
  assert.equal(learned.exitCode, 0);
  assert.equal(
    await readFile(join(data, 'friends', 'ada.json'), 'utf8'),
    '{"version":2,"name":"ada","langs":["de","eo"]}',
  );
});

test('a step up that throws flies on as a bug of the tool, INTERNAL_ERROR with exit 2', async t => {
  const data = await holding(t, '{"name":"ada","lang":"de"}');
  assert.deepEqual(await called(data, 'broken'), [2, 'bug', 'INTERNAL_ERROR', false]);
});
