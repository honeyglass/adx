import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { after, code, effect, global, multiline, read, schema, step, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string(),
    lang: z.string().default('en'),
    style: z.enum(['casual', 'formal']).default('casual'),
  }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

const AddInput = z.object({ name: z.string(), lang: z.string() });

const add = effect({
  description: 'remembers a friend',
  input: AddInput,
  example: { name: 'ada', lang: 'de' },
  plan: {
    output: AddInput,
    run: friend => friend,
  },
  next: (_, friend) => [greet.step({ lang: friend.lang }), step('wave to the friend')],
});

const note = read({
  description: 'notes a name',
  input: z.object({ text: multiline() }),
  example: { text: 'Ada' },
  output: z.object({ text: z.string() }),
  run: ({ text }) => ({ text }),
  next: (_, { text }) => [greet.step({ name: text }).requires('style')],
});

const find = read({
  description: 'finds friends',
  input: z.object({
    tags: z.array(z.string()),
    limit: z.number(),
    exact: z.boolean().optional(),
    near: z.object({ city: z.string() }).optional(),
  }),
  example: { tags: ['bug'], limit: 1 },
  output: z.object({ found: z.number() }),
  run: () => ({ found: 0 }),
});

// Every form a value takes on the command line, one step each.
const probe = read({
  description: 'names steps',
  output: z.object({}),
  run: () => ({}),
  next: () => [
    greet.step({ name: "Ada O'Hara" }),
    greet.step({ name: '-x' }),
    greet.step({ name: '' }),
    find.step({ tags: ['a', 'b c'], limit: 3, exact: true }),
    find.step({ exact: false, near: { city: 'Rome' } }),
    greet.step({ name: '=ls' }),
    greet.step({ name: '~ada' }),
    find.step({ tags: ['a'], limit: 1e21 }),
    find.step({ tags: ['a'], limit: 1e-7 }),
  ],
});

const unknownBlock = code('UNKNOWN_BLOCK', 'fix', 'Use a block the CV has');

const show = read({
  description: 'shows a CV',
  input: z.object({ cv: z.string().regex(/^[a-z]+$/), block: z.string() }),
  example: { cv: 'ada', block: 'awards' },
  values: { block: () => [{ value: 'awards' }] },
  output: z.object({ cv: z.string(), block: z.string() }),
  run: ({ cv, block }) => ({ cv, block }),
});

const apply = effect({
  description: 'applies an edit',
  input: z.object({ cv: z.string().optional(), block: z.string() }),
  example: { block: 'awards' },
  plan: {
    output: z.object({}),
    run: ({ block }, { refuse }) => refuse(unknownBlock.at('block', `${block} is no block`)),
  },
});

const move = effect({
  description: 'moves a block',
  input: z.object({ cv: z.string(), block: z.string() }),
  example: { cv: 'ada', block: 'awards' },
  plan: {
    output: z.object({}),
    run: ({ block }, { refuse }) =>
      refuse(unknownBlock.at('block', `${block} is no block`).next(greet.step({ name: 'x' }))),
  },
});

const broken = code('BROKEN', 'bug', 'Tell the person');
const lost = code('LOST', 'bug', 'Tell the person');

const crash = read({
  description: 'breaks',
  input: z.object({ which: z.enum(['own', 'followed']) }),
  example: { which: 'own' },
  output: z.object({}),
  run: ({ which }, { refuse }) =>
    which === 'own'
      ? refuse(broken.issue('it broke').next(show.step({ cv: 'x' })))
      : refuse(lost.issue('it got lost')),
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet, note, find, probe, show, apply, move, crash, friends: { add } },
  next: [
    after(add, (_, { name }) => [step(`tell ${name} hello`)]),
    after([add, note], () => [step('after either')]),
    after(unknownBlock, () => [show.step().carry('cv', 'block').lists('block')]),
    after(lost, () => [show.step()]),
  ],
});

// A command stands in one tool only, so friends lists an add of its own.
const remember = effect({
  description: 'remembers a friend',
  input: AddInput,
  example: { name: 'ada', lang: 'de' },
  plan: {
    output: AddInput,
    run: friend => friend,
  },
});

const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');

const friends = tool({
  name: 'friends',
  version: '0.1.0',
  description: 'x',
  commands: {
    add: remember,
    count: read({
      description: 'counts the friends',
      output: z.object({}),
      run: (_, { refuse }) =>
        refuse(noFriends.issue('No friend is stored yet').next(remember.step())),
    }),
    wave: read({
      description: 'x',
      output: z.object({}),
      run: (_, { refuse }) =>
        refuse(noFriends.issue('No friend is stored yet').next(step('wave to the friend'))),
    }),
    list: read({
      description: 'x',
      output: z.object({}),
      run: (_, { refuse }) => refuse(noFriends.issue('No friend is stored yet')),
    }),
  },
});

const answerOf = async (made: typeof hello, ...argv: string[]) => {
  const { exitCode, stdout } = await run(made, argv);
  return { exitCode, ...answerIn(stdout, z.unknown()) };
};

const commandsOf = (answer: { next?: { command?: string }[] }) =>
  answer.next?.map(step => step.command);

test('next names a command with the fields it gives, and needs the required ones it leaves open', async () => {
  const { exitCode, next } = await answerOf(
    hello,
    'friends',
    'add',
    '--name',
    'bob',
    '--lang',
    'de',
  );
  assert.equal(exitCode, 0);
  assert.deepEqual(next?.slice(0, 2), [
    { description: 'greets one person', command: 'hello greet --lang de', requires: ['name'] },
    { description: 'wave to the friend' },
  ]);
});

test('a step needs an optional field only when it says so', async () => {
  const { next } = await answerOf(hello, 'note', '--text', 'Ada');
  assert.deepEqual(next?.[0], {
    description: 'greets one person',
    command: 'hello greet --name Ada',
    requires: ['style'],
  });
});

test('every value is written for the shell: quoted, after = when it starts with a dash, repeated, as a boolean, or in --input', async () => {
  const answer = await answerOf(hello, 'probe');
  assert.deepEqual(commandsOf(answer), [
    "hello greet --name 'Ada O'\\''Hara'",
    'hello greet --name=-x',
    "hello greet --name ''",
    "hello find --tags a --tags 'b c' --limit 3 --exact",
    `hello find --input '{"exact":false,"near":{"city":"Rome"}}'`,
    "hello greet --name '=ls'",
    "hello greet --name '~ada'",
    `hello find --tags a --input '{"limit":1e+21}'`,
    `hello find --tags a --input '{"limit":1e-7}'`,
  ]);
  assert.deepEqual(answer.next?.[4]?.requires, ['tags', 'limit']);
});

test('a dry run answers the step that runs the same call for real, and no other', async () => {
  const argv = ['friends', 'add', '--name', 'bob b', '--lang', 'de', '--dry-run'];
  const { next } = await answerOf(hello, ...argv);
  assert.deepEqual(next, [
    {
      description: 'the same call for real',
      command: "hello friends add --name 'bob b' --lang de",
    },
  ]);
});

test('after adds its steps behind the own ones, for one command and for a list, in their order', async () => {
  const added = await answerOf(hello, 'friends', 'add', '--name', 'bob', '--lang', 'de');
  assert.deepEqual(
    added.next?.map(step => step.description),
    ['greets one person', 'wave to the friend', 'tell bob hello', 'after either'],
  );
  const noted = await answerOf(hello, 'note', '--text', 'Ada');
  assert.deepEqual(
    noted.next?.map(step => step.description),
    ['greets one person', 'after either'],
  );
});

test('invoke answers the steps the tool prints', async () => {
  const answer = await add.invoke({ name: 'bob', lang: 'de' });
  assert.deepEqual(answer.next?.[0], {
    description: 'greets one person',
    command: 'hello greet --lang de',
    requires: ['name'],
  });
  assert.equal(answer.next?.length, 4);
});

test('a line break in a step at a terminal stands as its bytes, so each step keeps one line and runs as shown', async () => {
  const { stdout } = await run(hello, ['note', '--text', 'A\nB'], { tty: true });
  assert.ok(stdout.includes("\n  command      hello greet --name $'A\\012B'\n"), stdout);
});

test('a success at a terminal prints its next steps below the result, one group a step', async () => {
  const { stdout } = await run(hello, ['note', '--text', 'Ada'], { tty: true });
  assert.equal(
    stdout,
    [
      'ok      true',
      'code    OK',
      'action  none',
      'state   Nothing was changed.',
      '',
      'result:',
      '  text  Ada',
      '',
      'next:',
      '  description  greets one person',
      '  command      hello greet --name Ada',
      '  requires     style',
      '',
      '  description  after either',
      '',
    ].join('\n'),
  );
});

test("an after for a code gives every issue of the code its steps, behind the issue's own", async () => {
  const handler = await answerOf(hello, 'apply', '--cv', 'jane', '--block', 'nobody');
  assert.equal(handler.exitCode, 1);
  assert.deepEqual(
    handler.issues?.map(i => [i.code, i.path, commandsOf(i)]),
    [['UNKNOWN_BLOCK', 'block', ['hello show --cv jane --block']]],
  );
  // move names a step of its own, and the after of UNKNOWN_BLOCK follows it
  const own = await answerOf(hello, 'move', '--cv', 'jane', '--block', 'nobody');
  assert.deepEqual(commandsOf(own.issues[0] ?? {}), [
    'hello greet --name x',
    'hello show --cv jane --block',
  ]);
});

test('several after for one code, and one after for several codes, follow in the order of next', async () => {
  const taken = code('TAKEN', 'fix', 'Pick another name');
  const adding = effect({
    description: 'remembers a friend',
    input: AddInput,
    example: { name: 'ada', lang: 'de' },
    plan: {
      output: AddInput,
      run: friend => friend,
    },
  });
  const listing = read({ description: 'lists the friends', output: z.object({}), run: () => ({}) });
  const counting = read({
    description: 'counts the friends',
    output: z.object({}),
    run: (_, { refuse }) => refuse(noFriends.issue('No friend is stored yet')),
  });
  const naming = read({
    description: 'names a friend',
    output: z.object({}),
    run: (_, { refuse }) => refuse(taken.issue('The name is taken')),
  });
  const both = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { friends: { add: adding, list: listing, count: counting, name: naming } },
    next: [
      after(noFriends, () => [adding.step()]),
      after([noFriends, taken], () => [listing.step()]),
    ],
  });
  const [issue] = answerIn((await run(both, ['friends', 'count'])).stdout, z.unknown()).issues;
  assert.deepEqual(
    issue?.next.map(step => step.command),
    ['hello friends add', 'hello friends list'],
  );
  // TAKEN is the later code of its list, and only that after follows it
  const [named] = answerIn((await run(both, ['friends', 'name'])).stdout, z.unknown()).issues;
  assert.deepEqual(named?.next, [
    { description: 'lists the friends', command: 'hello friends list' },
  ]);
});

test('a refusal with action bug names the command of its issue, and the after of its code', async () => {
  const own = await run(hello, ['crash', '--which', 'own']);
  const answer = answerIn(own.stdout, z.unknown());
  assert.deepEqual(
    [own.exitCode, answer.action, answer.issues[0]?.next[0]?.command],
    [2, 'bug', 'hello show --cv x'],
  );
  assert.match(own.stderr, /BROKEN/);
  const followed = await answerOf(hello, 'crash', '--which', 'followed');
  assert.equal(followed.issues[0]?.next[0]?.command, 'hello show');
});

test('carry takes a field of the refused call only when the target accepts its value', async () => {
  const failsSchema = await answerOf(hello, 'apply', '--cv', 'Jane!', '--block', 'nobody');
  assert.equal(failsSchema.issues[0]?.next[0]?.command, 'hello show --block');
  const notGiven = await answerOf(hello, 'apply', '--block', 'nobody');
  assert.equal(notGiven.issues[0]?.next[0]?.command, 'hello show --block');
  const invoked = await apply.invoke({ cv: 'jane', block: 'nobody' });
  assert.equal(invoked.issues[0]?.next[0]?.command, 'hello show --cv jane --block');
});

test('a step carries the global fields a call takes into a command that takes them', async () => {
  const project = global({
    input: z.object({ project: z.string().max(8) }),
    example: { project: 'web' },
  });
  const noTeam = code('NO_TEAM', 'fix', 'Pick a team the project has');
  const ticket = project.read({
    description: 'shows a ticket',
    input: z.object({ id: z.number() }),
    example: { id: 7 },
    output: z.object({ id: z.number() }),
    run: ({ id }) => ({ id }),
  });
  const whoami = project.read({
    description: 'names the user',
    global: false,
    output: z.object({ user: z.string() }),
    run: () => ({ user: 'ada' }),
    next: () => [ticket.step()],
  });
  const labels = project.read({
    description: 'lists labels',
    input: z.object({ team: z.string().optional() }),
    output: z.object({ team: z.string().optional() }),
    run: ({ team }, { refuse }) =>
      team === 'none' ? refuse(noTeam.at('team', `The project has no team ${team}`)) : { team },
    next: () => [ticket.step({ id: 7 }), whoami.step()],
  });
  // its own project never passed the checks of the global one, so it reaches a global field only
  // through .carry, as far as the field takes it
  const rename = project.read({
    description: 'renames a project',
    global: false,
    input: z.object({ project: z.string() }),
    example: { project: 'web' },
    output: z.object({}),
    run: ({ project }, { refuse }) =>
      project === 'none' ? refuse(noTeam.at('project', `${project} has no team`)) : {},
    next: () => [ticket.step(), labels.step().carry('project')],
  });
  const tracker = tool({
    name: 'tracker',
    version: '1.0.0',
    description: 'files tickets',
    commands: { labels, whoami, rename, ticket },
    next: [after(noTeam, () => [ticket.step()])],
  });
  const listed = await answerOf(tracker, 'labels', '--team', 'core', '--project', 'web shop');
  assert.deepEqual(commandsOf(listed), [
    "tracker ticket --project 'web shop' --id 7",
    'tracker whoami',
  ]);
  const named = await answerOf(tracker, 'whoami');
  assert.deepEqual(named.next, [
    { description: 'shows a ticket', command: 'tracker ticket', requires: ['project', 'id'] },
  ]);
  const refused = await answerOf(tracker, 'labels', '--team', 'none', '--project', 'web');
  assert.equal(refused.issues[0]?.next[0]?.command, 'tracker ticket --project web');
  const renamed = await answerOf(tracker, 'rename', '--project', 'web');
  assert.deepEqual(
    renamed.next?.map(step => [step.command, step.requires]),
    [
      ['tracker ticket', ['project', 'id']],
      ['tracker labels --project web', undefined],
    ],
  );
  // longer than the global field takes: the carried value stays out
  const archived = await answerOf(tracker, 'rename', '--project', 'old-archive');
  assert.deepEqual(
    archived.next?.map(step => [step.command, step.requires]),
    [
      ['tracker ticket', ['project', 'id']],
      ['tracker labels', ['project']],
    ],
  );
  const unnamed = await answerOf(tracker, 'rename', '--project', 'none');
  assert.equal(unnamed.issues[0]?.next[0]?.command, 'tracker ticket');
});

test('the step of an issue keeps requires, as the same step does in next', async () => {
  const [issue] = answerIn((await run(friends, ['count'])).stdout, z.unknown()).issues;
  assert.deepEqual(issue?.next, [
    { description: 'remembers a friend', command: 'friends add', requires: ['name', 'lang'] },
  ]);
});

test('a step for the person shows in the next of its issue, an unknown option names the schema of the command, and an issue without a step has []', async () => {
  const [waved] = answerIn((await run(friends, ['wave'])).stdout, z.unknown()).issues;
  assert.deepEqual(waved?.next, [{ description: 'wave to the friend' }]);
  const [unknown] = answerIn(
    (await run(friends, ['count', '--name', ' '])).stdout,
    z.unknown(),
  ).issues;
  assert.deepEqual(unknown?.next, [
    { description: 'shows what count takes', command: 'friends schema count' },
  ]);
  const [bare] = answerIn((await run(friends, ['list'])).stdout, z.unknown()).issues;
  assert.deepEqual(bare?.next, []);
});

// A command stands in one tool only, so each tool below lists commands of its own.
const greetOne = () =>
  read({ description: 'greets one person', output: z.object({}), run: () => ({}) });

test('the tool alone answers its name, version, skill, commands and the step to schema', async () => {
  const solo = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    commands: { greet: greetOne() },
  });
  const { exitCode, ok, result, next } = await answerOf(solo);
  assert.deepEqual(
    { exitCode, ok, result, next },
    {
      exitCode: 0,
      ok: true,
      result: {
        name: 'hello',
        version: '0.1.0',
        description: 'greets people',
        skill: null,
        commands: [{ command: 'hello greet', description: 'greets one person' }],
      },
      next: [{ description: 'shows every command and its input', command: 'hello schema' }],
    },
  );
  const { stdout } = await run(solo, [], { tty: true });
  assert.equal(
    stdout,
    [
      'ok      true',
      'code    OK',
      'action  none',
      'state   Nothing was changed.',
      '',
      'result:',
      '  hello 0.1.0: greets people',
      '',
      '  Commands:',
      '    hello greet   greets one person',
      '',
      'next:',
      '  description  shows every command and its input',
      '  command      hello schema',
      '',
    ].join('\n'),
  );
  const skilled = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    skill: 'hello',
    commands: { greet: greetOne() },
  });
  assert.deepEqual((await answerOf(skilled)).result, {
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    skill: 'hello',
    commands: [{ command: 'hello greet', description: 'greets one person' }],
  });
});

test('a skill whose name has not the form Claude Code gives one is a DECLARATION error', async () => {
  const named = (skill: string) =>
    tool({
      name: 'hello',
      version: '0.1.0',
      description: 'x',
      skill,
      commands: { greet: greetOne() },
    });
  for (const skill of ['SKILL.md', '../x', 'a/b', 'Hello', '-x', '', 'a'.repeat(65)]) {
    const { exitCode, issues } = await answerOf(named(skill), 'greet');
    assert.deepEqual([exitCode, issues?.map(i => i.code)], [2, ['DECLARATION']], skill);
  }
  for (const skill of ['cookbook', '9-lives', 'a'.repeat(64)]) {
    assert.equal((await answerOf(named(skill), 'greet')).exitCode, 0, skill);
  }
});

test('start names the first steps, among them a step to schema', async () => {
  const RememberInput = z.object({ name: z.string(), lang: z.string() });

  const remember = effect({
    description: 'remembers a friend',
    input: RememberInput,
    example: { name: 'ada', lang: 'de' },
    plan: {
      output: RememberInput,
      run: friend => friend,
    },
  });
  const started = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    commands: { friends: { add: remember } },
    start: async () => [remember.step(), schema.step('friends add')],
  });
  const { next } = await answerOf(started);
  assert.deepEqual(next, [
    { description: 'remembers a friend', command: 'hello friends add', requires: ['name', 'lang'] },
    { description: 'shows the schema of friends add', command: 'hello schema friends add' },
  ]);
});

test('an after for a command or a code that names a command the tool does not list, and a step for the person after a code, are DECLARATION errors', async () => {
  const stray = read({ description: 'is listed nowhere', output: z.object({}), run: () => ({}) });
  const named = read({
    description: 'names a stray step',
    output: z.object({}),
    run: () => ({}),
    next: () => [stray.step()],
  });
  const twice = code('TWICE', 'fix', 'x');
  // the function of an after for a code gets nothing, so its steps are checked before the call runs
  const followed = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    commands: { greet: greetOne() },
    next: [
      after(stray, () => []),
      after(twice, () => [stray.step()]),
      after(noFriends, () => [step('ask the person')]),
      after(twice, () => [schema.step('persn')]),
      after([twice, noFriends], () => [step('ask the person')]),
    ],
  });
  const declared = await answerOf(followed, 'greet');
  assert.deepEqual(
    [declared.exitCode, declared.issues?.map(i => i.message)],
    [
      2,
      [
        'an after names a command that is listed nowhere, and hello does not list it',
        'the after for TWICE names the command that is listed nowhere, and hello does not list it',
        'the after for NO_FRIENDS names no command',
        'the after for TWICE names hello schema persn, and schema knows no persn',
        'the after for TWICE names no command',
      ],
    ],
  );
  const stepped = tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { named } });
  const answered = await answerOf(stepped, 'named');
  assert.deepEqual([answered.exitCode, answered.issues?.map(i => i.code)], [2, ['DECLARATION']]);
});

test('an after for a command whose function answers no list of steps is a DECLARATION error when the call writes its steps', async () => {
  const listed = greetOne();
  const unlisted = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { greet: listed },
    // @ts-expect-error a tool without types answers one step, not a list
    next: [after(listed, () => listed.step())],
  });
  const answer = await answerOf(unlisted, 'greet');
  assert.deepEqual(
    [answer.exitCode, answer.action, answer.issues?.map(i => [i.code, i.message])],
    [2, 'bug', [['DECLARATION', 'an after for hello greet answers no list of steps']]],
  );
});

test('an after that is made and not listed in next is a DECLARATION error on every call', async () => {
  const greet = read({ description: 'greets', output: z.object({}), run: () => ({}) });
  const count = read({ description: 'counts', output: z.object({}), run: () => ({}) });
  const none = code('NONE_YET', 'fix', 'Add one first');
  after(greet, () => [count.step()]);
  after(none, () => [count.step()]);
  // the after is named by the first command this tool lists, not by one of another tool
  const elsewhere = read({ description: 'is elsewhere', output: z.object({}), run: () => ({}) });
  tool({ name: 'other', version: '0.1.0', description: 'x', commands: { there: elsewhere } });
  after([elsewhere, count], () => []);
  const forgetful = tool({
    name: 'forgetful',
    version: '0.1.0',
    description: 'x',
    commands: { greet, count },
  });
  const { exitCode, stdout } = await run(forgetful, ['count']);
  const answer = answerIn(stdout, z.unknown());
  assert.deepEqual([exitCode, answer.action], [2, 'bug']);
  assert.deepEqual(
    answer.issues.map(issue => issue.message),
    [
      'an after for forgetful greet is made, and forgetful does not list it in next',
      'an after for NONE_YET is made, and forgetful does not list it in next',
      'an after for forgetful count is made, and forgetful does not list it in next',
    ],
  );
});

test('a tool is not refused for the after of another tool in the same process', async () => {
  const a = read({ description: 'a', output: z.object({}), run: () => ({}) });
  const b = read({ description: 'b', output: z.object({}), run: () => ({}) });
  const empty = code('EMPTY', 'fix', 'Fill it first');
  const first = tool({
    name: 'first',
    version: '0.1.0',
    description: 'x',
    commands: { a },
    next: [after(a, () => [a.step()])],
  });
  const second = tool({
    name: 'second',
    version: '0.1.0',
    description: 'x',
    commands: { b },
    next: [after(b, () => [b.step()]), after(empty, () => [b.step()])],
  });
  assert.equal((await run(first, ['a'])).exitCode, 0);
  assert.equal((await run(second, ['b'])).exitCode, 0);
});

test('an after for a code whose steps name no command belongs to no tool, and refuses none', async () => {
  const alone = code('ALONE', 'fix', 'Ask the person');
  after(alone, () => [step('ask the person')]);
  after(alone, () => [schema.step('greet')]);
  after(alone, () => []);
  const calm = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { greet: greetOne() },
  });
  const answer = await answerOf(calm, 'greet');
  assert.deepEqual([answer.exitCode, answer.issues], [0, []]);
});

test('a step to schema with a name schema does not know is a DECLARATION error', async () => {
  const person = z.object({ name: z.string() });
  const pointing = (name: string) =>
    read({
      description: 'points at a schema',
      output: z.object({}),
      run: () => ({}),
      next: () => [schema.step(name)],
    });
  const known = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    schemas: { person },
    commands: {
      shape: pointing('person'),
      command: pointing('friends add'),
      friends: { add: greetOne() },
    },
  });
  assert.deepEqual(commandsOf(await answerOf(known, 'shape')), ['hello schema person']);
  assert.deepEqual(commandsOf(await answerOf(known, 'command')), ['hello schema friends add']);
  const typo = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { typo: pointing('persn') },
  });
  const refused = await answerOf(typo, 'typo');
  assert.deepEqual(
    [refused.exitCode, refused.issues?.map(i => i.message)],
    [2, ['a step names hello schema persn, and schema knows no persn']],
  );
});

test('a step no function of adx made is a DECLARATION error, from next, from an issue and from start', async () => {
  const byHand: unknown = { description: 'greets one person', command: 'hello greet' };
  const loose = read({
    description: 'answers',
    output: z.object({}),
    run: () => ({}),
    // @ts-expect-error a tool without types passes a step by hand
    next: () => [byHand],
  });
  const own = code('OWN_STEP', 'fix', 'Greet first');
  const refused = read({
    description: 'refuses with a step by hand',
    output: z.object({}),
    // @ts-expect-error a tool without types passes a step by hand
    run: (_, { refuse }) => refuse(own.issue('x').next(byHand)),
  });
  const broken = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { loose, refused },
    // @ts-expect-error a tool without types passes a step by hand
    start: () => [byHand],
  });
  const calls: [string[], string][] = [
    [['loose'], 'hello loose'],
    [['refused'], 'hello refused'],
    [[], 'hello'],
  ];
  for (const [argv, place] of calls) {
    const { exitCode, stdout } = await run(broken, argv);
    const answer = answerIn(stdout, z.unknown());
    assert.deepEqual([exitCode, answer.action], [2, 'bug'], place);
    assert.deepEqual(
      answer.issues.map(issue => [issue.code, issue.message]),
      [
        [
          'DECLARATION',
          `a step of ${place} was not made by command.step(), schema.step() or step()`,
        ],
      ],
      place,
    );
  }
});

test('invoke of a command no tool lists answers a step it cannot write as a DECLARATION error, and never rejects', async () => {
  const own = code('OWN_STEP', 'fix', 'Greet first');
  const byHand: unknown = { description: 'greets one person', command: 'hello greet' };
  const refusing = (made: unknown) =>
    read({
      description: 'refuses with a step',
      output: z.object({}),
      // @ts-expect-error a tool without types passes a step by hand
      run: (_, { refuse }) => refuse(own.issue('x').next(made)),
    });
  const answers = [await refusing(greet.step()).invoke({}), await refusing(byHand).invoke({})];
  assert.deepEqual(
    answers.map(answer => [answer.action, answer.issues.map(i => [i.code, i.message, i.next])]),
    [
      [
        'bug',
        [
          [
            'DECLARATION',
            'a step names the command that greets one person, and only a call of the tool writes its line',
            [],
          ],
        ],
      ],
      [
        'bug',
        [
          [
            'DECLARATION',
            'a step of the issue OWN_STEP was not made by command.step(), schema.step() or step()',
            [],
          ],
        ],
      ],
    ],
  );
});
