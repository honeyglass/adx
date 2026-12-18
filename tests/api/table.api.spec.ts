import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import {
  bearer,
  cwd,
  dir,
  effect,
  envDir,
  envUrl,
  global,
  inFile,
  list,
  marker,
  outFile,
  read,
  remote,
  root,
  stored,
  tool,
} from '@honeyglass/adx';
import type { Tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greet = read({
  description: 'greets one person',
  output: z.object({ greeting: z.string() }),
  run: () => ({ greeting: 'Hello!' }),
});
const add = effect({
  description: 'remembers a friend',
  plan: {
    output: z.object({ added: z.boolean() }),
    run: () => ({ added: true }),
  },
});
const count = read({
  description: 'counts the friends',
  output: z.object({ friends: z.number() }),
  run: () => ({ friends: 0 }),
});
const show = read({
  description: 'shows the friends',
  output: z.object({ friends: z.array(z.never()) }),
  run: () => ({ friends: [] }),
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet, friends: { add, count, old: { show } } },
});

const answerOf = async (tool: Tool, ...argv: string[]) => {
  const { exitCode, stdout } = await run(tool, argv);
  return { exitCode, ...answerIn(stdout, z.unknown()) };
};

test('a nested table is a group, and its words call its commands', async () => {
  assert.deepEqual((await answerOf(hello, 'friends', 'count')).result, { friends: 0 });
  assert.deepEqual((await answerOf(hello, 'friends', 'old', 'show')).result, { friends: [] });
});

test('a group called alone lists every command below it', async () => {
  const { exitCode, result } = await answerOf(hello, 'friends');
  assert.equal(exitCode, 0);
  assert.deepEqual(result, {
    commands: [
      { command: 'hello friends add', description: 'remembers a friend' },
      { command: 'hello friends count', description: 'counts the friends' },
      { command: 'hello friends old show', description: 'shows the friends' },
    ],
  });
  const { stdout } = await run(hello, ['friends'], { tty: true });
  assert.equal(
    stdout,
    [
      'ok      true',
      'code    OK',
      'action  none',
      'state   Nothing was changed.',
      '',
      'result:',
      '  hello friends add       remembers a friend',
      '  hello friends count     counts the friends',
      '  hello friends old show  shows the friends',
      '',
    ].join('\n'),
  );
});

test('an unknown word names the call that lists the words in its place', async () => {
  const top = await answerOf(hello, 'grete');
  assert.equal(top.exitCode, 1);
  assert.deepEqual(
    top.issues?.map(i => [i.code, i.message, i.next[0]?.command]),
    [['UNKNOWN_COMMAND', 'hello has no command grete', 'hello']],
  );
  const inGroup = await answerOf(hello, 'friends', 'ad', '--name', 'x');
  assert.deepEqual(
    inGroup.issues?.map(i => [i.code, i.message, i.next[0]?.command]),
    [['UNKNOWN_COMMAND', 'hello friends has no command ad', 'hello friends']],
  );
});

test('a word the table holds only by inheritance is no command', async () => {
  const { issues } = await answerOf(hello, 'toString');
  assert.deepEqual(
    issues?.map(i => i.code),
    ['UNKNOWN_COMMAND'],
  );
});

test('a key of more than one word, or with other signs, is a DECLARATION error', async () => {
  const one = read({ description: 'x', output: z.object({}), run: () => ({}) });
  const two = read({ description: 'x', output: z.object({}), run: () => ({}) });
  const three = read({ description: 'x', output: z.object({}), run: () => ({}) });
  const broken = tool({
    name: 'broken',
    version: '0.1.0',
    description: 'x',
    commands: { one, 'add indexed': two, notes: { 'a.b': three } },
  });
  const { exitCode, action, issues } = await answerOf(broken, 'one');
  assert.equal(exitCode, 2);
  assert.equal(action, 'bug');
  assert.deepEqual(
    issues?.map(i => i.code),
    ['DECLARATION', 'DECLARATION'],
  );
});

test('a tool name, root, stored kind or variable without its form, or a root named like an option of adx, is a DECLARATION error', async () => {
  type Parts = Partial<Parameters<typeof tool>[0]>;
  // a command stands in one tool, so each tool gets its own
  const made = (parts: Parts) =>
    tool({
      name: 'hello',
      version: '0.1.0',
      description: 'x',
      commands: { greet: read({ description: 'greets', output: z.object({}), run: () => ({}) }) },
      ...parts,
    });
  const at = (url: string, variable = 'HELLO_TOKEN') =>
    remote('hello', { label: 'the hello server', url, auth: bearer(variable) });
  const broken: [string, Parts][] = [
    ...['my tool;id', '../x', 'Hello', '-x', '', 'a'.repeat(65)].map((name): [string, Parts] => [
      name,
      { name },
    ]),
    ...['../../up', 'a b', 'input', 'dry-run', 'dryRun', 'fields', 'cursor', 'version', 'help'].map(
      (name): [string, Parts] => [
        name,
        { roots: [root(name, envDir('UP_HOME'), { description: 'holds the files of the test' })] },
      ],
    ),
    ['cwd input', { roots: [root('input', cwd, { description: 'holds the files of the test' })] }],
    [
      'MY VAR',
      { roots: [root('home', envDir('MY VAR'), { description: 'holds the files of the test' })] },
    ],
    ['a/b', { stored: [stored('a/b', 1, z.object({ n: z.number() }))] }],
    ['A;B', { remotes: [at('https://hello.example.com', 'A;B')] }],
    [
      'X-Y',
      {
        remotes: [
          remote('hello', {
            label: 'the hello server',
            url: envUrl('X-Y', 'https://hello.example.com'),
          }),
        ],
      },
    ],
  ];
  for (const [name, parts] of broken) {
    const { exitCode, issues } = await answerOf(made(parts), 'greet');
    assert.deepEqual([exitCode, issues?.map(i => i.code)], [2, ['DECLARATION']], name);
  }
  const fine: Parts[] = [
    { name: '9-lives' },
    {
      roots: [
        root('home', envDir('HELLO_HOME'), { description: 'holds the files of the test' }),
        root('work-2', cwd, { description: 'holds the files of the test' }),
      ],
    },
    { stored: [stored('friend', 1, z.object({ n: z.number() }))] },
    { remotes: [at(envUrl('HELLO_URL', 'https://hello.example.com'), 'hello_token')] },
  ];
  for (const parts of fine) assert.equal((await answerOf(made(parts), 'greet')).exitCode, 0);
});

test('a version that is no token of RFC 9110 is a DECLARATION error, as user-agent names it', async () => {
  const made = (version: string) =>
    tool({
      name: 'hello',
      version,
      description: 'x',
      commands: { greet: read({ description: 'greets', output: z.object({}), run: () => ({}) }) },
    });
  // a space, a slash, a line feed, a sign outside ASCII and the empty text
  for (const version of ['1.0 beta', '1.0/2', '1.0\n', '1.0.0é', '']) {
    const { exitCode, issues } = await answerOf(made(version), 'greet');
    assert.deepEqual([exitCode, issues?.map(i => i.code)], [2, ['DECLARATION']], version);
    assert.equal(
      issues?.[0]?.message,
      `the version ${JSON.stringify(version)} is no token of RFC 9110: letters, digits and !#$%&'*+-.^_\`|~`,
    );
  }
  // and every sign of a token, one at a time
  const signs = [..."!#$%&'*+-.^_`|~"].map(sign => `1.0${sign}1`);
  for (const version of ['1.0.0', '2.1.0-rc.1', '1.0.0+build.5', ...signs]) {
    assert.equal((await answerOf(made(version), 'greet')).exitCode, 0, version);
  }
});

test('a command listed in two places is a DECLARATION error', async () => {
  const once = read({ description: 'x', output: z.object({}), run: () => ({}) });
  const twice = tool({
    name: 'twice',
    version: '0.1.0',
    description: 'x',
    commands: { a: once, b: once },
  });
  const { exitCode, issues } = await answerOf(twice, 'a');
  assert.equal(exitCode, 2);
  assert.deepEqual(
    issues?.map(i => i.code),
    ['DECLARATION'],
  );
});

test('a field named like an option adx gives the command is a DECLARATION error', async () => {
  const Item = z.object({ code: z.string() });
  const fields = (input: z.ZodObject) =>
    tool({
      name: 'clash',
      version: '0.1.0',
      description: 'x',
      commands: {
        // a JavaScript caller passes what the type checker refuses
        each: list({
          description: 'x',
          input,
          item: Item,
          key: 'code',
          fields: [],
          run: () => ({ items: [] }),
        }),
        change: effect({
          description: 'x',
          input,
          plan: {
            output: z.object({}),
            run: () => ({}),
          },
        }),
      },
    });
  const clashes = await answerOf(
    fields(z.object({ cursor: z.string(), dryRun: z.boolean() })),
    'each',
  );
  assert.equal(clashes.exitCode, 2);
  // cursor clashes only on the list, dry-run on both
  assert.equal(clashes.issues?.length, 3);
  const free = await answerOf(
    fields(z.object({ version: z.string() })),
    'change',
    '--version',
    '3',
  );
  assert.deepEqual([free.exitCode, free.result], [0, {}]);
  // a global field reaches every list, which has --cursor from adx, and no effect has it; a
  // JavaScript caller passes what the type checker refuses
  const project = global({
    input: z.object({ cursor: z.string() }) as z.ZodObject,
    example: { cursor: 'a' },
  });
  const each = project.list({
    description: 'x',
    item: Item,
    key: 'code',
    fields: [],
    run: () => ({ items: [] }),
  });
  const change = project.effect({
    description: 'x',
    plan: {
      output: z.object({}),
      run: () => ({}),
    },
  });
  const globals = tool({
    name: 'clash',
    version: '0.1.0',
    description: 'x',
    commands: { each, change },
  });
  const refused = await answerOf(globals, 'change', '--cursor', 'a');
  assert.deepEqual(
    [refused.exitCode, refused.issues?.map(i => [i.code, i.path, i.message])],
    [2, [['DECLARATION', undefined, 'each has a field cursor, and adx gives it --cursor']]],
  );
});

test('a field named like a root is a DECLARATION error, for a root from envDir or not', async () => {
  const home = root('home', envDir('CLASH_HOME'), { description: 'holds the friends' });
  const module = root('module', marker('go.mod'), { description: 'holds the module' });
  const here = root('here', cwd, { description: 'holds the work' });
  const takes = (field: string) =>
    read({
      description: 'x',
      input: z.object({ [field]: z.string() }),
      output: z.object({}),
      run: () => ({}),
    });
  const clash = tool({
    name: 'clash',
    version: '0.1.0',
    description: 'x',
    roots: [home, module, here],
    commands: { one: takes('home'), two: takes('module'), three: takes('here') },
  });
  const { exitCode, issues } = await answerOf(clash, 'one');
  assert.deepEqual(
    [exitCode, issues?.map(i => i.message)],
    [
      2,
      [
        'one has a field home, and a root of the tool has that name',
        'two has a field module, and a root of the tool has that name',
        'three has a field here, and a root of the tool has that name',
      ],
    ],
  );
});

test('a root without description and a path field without label are a DECLARATION error, in every form of the field', async () => {
  // @ts-expect-error a root says what it holds
  const bare = root('bare', envDir('BARE_HOME'));
  const blank = root('blank', envDir('BLANK_HOME'), { description: '  ' });
  const home = root('home', envDir('NAMED_HOME'), { description: 'holds the notes' });
  const note = read({
    description: 'x',
    input: z.object({
      // @ts-expect-error a path field names its file
      file: inFile(home),
      // @ts-expect-error a path field names its directory
      parts: z.array(z.object({ directory: dir(home) })),
      // a clone Zod makes of the field keeps the mark
      // @ts-expect-error a path field names its file
      described: inFile(home, {}).describe('the note'),
      // @ts-expect-error a path field names its file
      refined: inFile(home, {}).refine(() => true),
      // @ts-expect-error a path field names its file
      meta: outFile(home, {}).meta({ description: 'the note' }),
      // @ts-expect-error a path field names its directory
      optional: dir(home, {}).describe('the directory').optional(),
      spaced: inFile(home, { label: '  ' }).describe('the note'),
    }),
    example: {
      file: 'a.md',
      parts: [],
      described: 'a.md',
      refined: 'a.md',
      meta: 'a.md',
      spaced: 'a.md',
    },
    output: z.object({}),
    run: () => ({}),
  });
  const unsaid = tool({
    name: 'unsaid',
    version: '0.1.0',
    description: 'x',
    roots: [bare, blank, home],
    commands: { note },
  });
  const { exitCode, issues } = await answerOf(unsaid, 'note');
  assert.deepEqual(
    [exitCode, issues?.map(i => i.message)],
    [
      2,
      [
        'the root bare has no description',
        'the root blank has no description',
        'unsaid note has a path field at file without label',
        'unsaid note has a path field at parts.*.directory without label',
        'unsaid note has a path field at described without label',
        'unsaid note has a path field at refined without label',
        'unsaid note has a path field at meta without label',
        'unsaid note has a path field at optional without label',
        'unsaid note has a path field at spaced without label',
      ],
    ],
  );
});

test('two fields that make one option are a DECLARATION error', async () => {
  const both = tool({
    name: 'both',
    version: '0.1.0',
    description: 'x',
    commands: {
      due: read({
        description: 'x',
        input: z.object({ dueDate: z.string(), 'due-date': z.string() }),
        example: { dueDate: 'x', 'due-date': 'y' },
        output: z.object({}),
        run: () => ({}),
      }),
    },
  });
  const { exitCode, issues } = await answerOf(both, 'due', '--due-date', 'x');
  assert.deepEqual([exitCode, issues?.map(i => i.code)], [2, ['DECLARATION']]);
});

test('an option with no command after it names the call that lists the commands', async () => {
  for (const [argv, place] of [
    [['--help'], 'hello'],
    [['friends', '--help'], 'hello friends'],
  ] as const) {
    const { exitCode, issues } = await answerOf(hello, ...argv);
    assert.deepEqual(
      [exitCode, issues?.map(i => [i.code, i.message, i.next[0]?.command])],
      [1, [['OPTION_BEFORE_COMMAND', `--help needs a command, and ${place} names none`, place]]],
    );
  }
});

test('an example that fails the schema of its command is a DECLARATION error, one per place', async () => {
  const input = z.object({ key: z.string().regex(/^[A-Z]+-\d+$/), count: z.number().int() });
  const show = read({
    description: 'x',
    input,
    example: { key: 'cw-112', count: 1.5 },
    output: z.object({}),
    run: () => ({}),
  });
  const fine = read({
    description: 'x',
    input,
    example: { key: 'CW-112', count: 2 },
    output: z.object({}),
    run: () => ({}),
  });
  const shows = (command: typeof show) =>
    tool({ name: 'tracker', version: '0.1.0', description: 'x', commands: { show: command } });
  const failed = await answerOf(shows(show), 'show', '--key', 'CW-112', '--count', '2');
  assert.deepEqual(
    [failed.exitCode, failed.action, failed.issues?.map(i => i.code)],
    [2, 'bug', ['DECLARATION', 'DECLARATION']],
  );
  // the message up to the reason of Zod, which is Zod's wording
  assert.deepEqual(
    failed.issues?.map(i => i.message.slice(0, i.message.indexOf(': '))),
    [
      'tracker show has the example {"key":"cw-112","count":1.5}, which fails its input at key',
      'tracker show has the example {"key":"cw-112","count":1.5}, which fails its input at count',
    ],
  );
  const passed = await answerOf(shows(fine), 'show', '--key', 'CW-112', '--count', '2');
  assert.deepEqual([passed.exitCode, passed.result], [0, {}]);
});

test('an example on which the input throws is one DECLARATION error that names it', async () => {
  // JSON.parse throws on a text that is no JSON, inside the schema
  const input = z.object({ n: z.string().transform(text => JSON.parse(text)) });
  const show = read({
    description: 'x',
    input,
    example: { n: 'boom' },
    output: z.object({}),
    run: () => ({}),
  });
  const broken = tool({ name: 'tracker', version: '0.1.0', description: 'x', commands: { show } });
  const { exitCode, issues } = await answerOf(broken, 'show', '--n', '1');
  assert.deepEqual(
    [exitCode, issues?.map(i => [i.code, i.message.slice(0, i.message.indexOf(': '))])],
    [2, [['DECLARATION', 'tracker show has the example {"n":"boom"}, and its input threw on it']]],
  );
});

test('a global example that fails the global input is a DECLARATION error of each command that takes it', async () => {
  const project = global({
    input: z.object({ project: z.string().regex(/^[a-z]+-[a-z]+$/) }),
    example: { project: 'web' },
  });
  const labels = project.read({ description: 'x', output: z.object({}), run: () => ({}) });
  const whoami = project.read({
    description: 'x',
    global: false,
    output: z.object({}),
    run: () => ({}),
  });
  const tracker = tool({
    name: 'tracker',
    version: '0.1.0',
    description: 'x',
    commands: { labels, whoami },
  });
  const { exitCode, issues } = await answerOf(tracker, 'whoami');
  assert.deepEqual([exitCode, issues?.map(i => i.code)], [2, ['DECLARATION']]);
});
