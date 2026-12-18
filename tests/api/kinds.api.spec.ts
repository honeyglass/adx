import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { code, effect, list, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
const shortName = code('SHORT_NAME', 'fix', 'Pass a name of two letters or more');

const ran: string[] = [];

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string(), times: z.number().default(1) }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }, { refuse }) => {
    const [first, ...rest] = [
      ...(name.trim() === '' ? [blankName.at('name', 'The name holds no letter')] : []),
      ...(name.length < 2 ? [shortName.at('name', 'The name holds fewer than two letters')] : []),
    ];
    if (first !== undefined) return refuse(first, ...rest);
    ran.push(name);
    return { greeting: `Hello, ${name}!` };
  },
  text: result => result.greeting,
});

const Language = z.object({ code: z.string(), name: z.string() });

const languages = list({
  description: 'lists the languages',
  item: Language,
  key: 'code',
  fields: ['name'],
  pageSize: 2,
  run: (_, { page }) => ({ items: [{ code: 'de', name: 'German' }], total: page.size }),
});

const sized = list({
  description: 'answers the size of its page',
  item: Language,
  key: 'code',
  fields: ['name'],
  run: (_, { page }) => ({ items: [], total: page.size }),
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet, languages, sized },
});

test('a handler answers every issue of its rule at once, and does its work only when the rule passed', async () => {
  ran.length = 0;
  const { exitCode, stdout } = await run(hello, ['greet', '--name', ' ']);
  assert.equal(exitCode, 1);
  assert.deepEqual(
    answerIn(stdout, z.unknown()).issues?.map(i => [i.code, i.path]),
    [
      ['BLANK_NAME', 'name'],
      ['SHORT_NAME', 'name'],
    ],
  );
  assert.deepEqual(ran, []);
});

test('the handler runs only on an input that passed the schema', async () => {
  ran.length = 0;
  const { stdout } = await run(hello, ['greet', '--times', 'x']);
  assert.deepEqual(
    answerIn(stdout, z.unknown()).issues?.map(i => i.code),
    ['INVALID_INPUT', 'INVALID_INPUT'],
  );
  assert.deepEqual(ran, []);
});

test('text sets the terminal form of a read, and JSON stays whole', async () => {
  assert.equal(
    (await run(hello, ['greet', '--name', 'Ada'], { tty: true })).stdout,
    'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n\nresult:\n  Hello, Ada!\n',
  );
  assert.equal(
    (await run(hello, ['greet', '--name', 'Ada'])).stdout,
    '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
      '"result":{"greeting":"Hello, Ada!"},"issues":[],"next":[]}\n',
  );
});

test('a list answers what its handler returns for the page', async () => {
  const { exitCode, stdout } = await run(hello, ['languages']);
  assert.equal(exitCode, 0);
  assert.equal(
    stdout,
    '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
      '"result":{"items":[{"code":"de","name":"German"}],"total":2},"issues":[],"next":[]}\n',
  );
});

test('a read and a list refuse --dry-run as an unknown option', async () => {
  for (const command of ['greet', 'languages']) {
    const { exitCode, stdout } = await run(hello, [command, '--dry-run']);
    const issues = answerIn(stdout, z.unknown()).issues?.map(i => [i.code, i.path]);
    assert.deepEqual([command, exitCode, issues], [command, 1, [['UNKNOWN_OPTION', 'dry-run']]]);
  }
});

test('a list that names no page size gets a page of 50', async () => {
  const { stdout } = await run(hello, ['sized']);
  assert.equal(
    stdout,
    '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
      '"result":{"items":[],"total":50},"issues":[],"next":[]}\n',
  );
});

test('an effect with apply and no apply.verify, beside a plan.output that is no object, or with a key in both, or a command without output or item, or an apply without apply.output, is a DECLARATION error at startup', async () => {
  const set = effect({
    description: 'sets one id',
    plan: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
    // @ts-expect-error apply declares verify, as a tool without types gives it
    apply: { output: z.object({ name: z.string() }), run: () => ({ name: 'b' }) },
  });
  const put = effect({
    description: 'puts the ids',
    plan: { output: z.array(z.string()), run: () => ['a'] },
    apply: {
      // @ts-expect-error plan.output is an object, as a tool without types gives it
      output: z.object({ id: z.string() }),
      run: () => ({ id: 'b' }),
      verify: () => set.step(),
    },
  });
  const twice = effect({
    description: 'files one id twice',
    plan: {
      output: z.object({ id: z.string(), name: z.string() }),
      run: () => ({ id: 'a', name: 'A' }),
    },
    apply: {
      // @ts-expect-error a field stands in one output, as a tool without types gives it
      output: z.object({ id: z.string(), url: z.string() }),
      run: () => ({ id: 'b', url: 'https://example.com/b' }),
      verify: () => set.step(),
    },
  });
  // @ts-expect-error a read declares output, as a tool without types gives it
  const bare = read({ description: 'shows nothing declared', run: () => ({ id: 'a' }) });
  const blank = effect({
    description: 'plans nothing declared',
    // @ts-expect-error plan declares output, as a tool without types gives it
    plan: { run: () => ({ id: 'a' }) },
  });
  const sent = effect({
    description: 'sends an id',
    plan: { output: z.object({ name: z.string() }), run: () => ({ name: 'A' }) },
    // @ts-expect-error apply declares output, as a tool without types gives it
    apply: { run: () => ({ id: 'b' }), verify: () => set.step() },
  });
  // apply beside a plan without output: the one issue is the missing plan.output
  const added = effect({
    description: 'adds an id to nothing declared',
    // @ts-expect-error plan declares output, as a tool without types gives it
    plan: { run: () => ({}) },
    apply: {
      // @ts-expect-error without plan.output, the type sees no object that apply's fields join
      output: z.object({ id: z.string() }),
      run: () => ({ id: 'b' }),
      verify: () => set.step(),
    },
  });
  const rows = list({
    description: 'lists rows declared nowhere',
    // @ts-expect-error without item, the key names no field of it
    key: 'id',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  const kept = tool({
    name: 'kept',
    version: '0.1.0',
    description: 'keeps',
    commands: { set, put, twice, bare, blank, sent, added, rows },
  });
  const { exitCode, stdout } = await run(kept, []);
  const answer = answerIn(stdout, z.unknown());
  assert.deepEqual([answer.code, answer.result, answer.next], ['REFUSED', null, []]);
  const issues = answer.issues.map(i => [i.code, i.message]);
  assert.deepEqual(
    [exitCode, issues],
    [
      2,
      [
        ['DECLARATION', 'kept set has apply and no apply.verify, the call that shows what it left'],
        [
          'DECLARATION',
          "kept put has apply.output, and its plan.output is no z.object(), which apply's fields join",
        ],
        [
          'DECLARATION',
          'kept twice declares id in plan.output and in apply.output, which join into one answer',
        ],
        ['DECLARATION', 'kept sent has apply and no apply.output, the schema of what apply adds'],
        ['DECLARATION', 'kept bare has no output, the schema of its answer'],
        ['DECLARATION', 'kept blank has no plan.output, the schema of what plan answers'],
        ['DECLARATION', 'kept added has no plan.output, the schema of what plan answers'],
        ['DECLARATION', 'kept rows has no item, the schema of each item'],
      ],
    ],
  );
});

test('an effect whose apply.output, or whose plan.output beside apply, takes other fields is a DECLARATION error at startup; a strict apply.output, and a loose plan.output without apply, are not', async () => {
  const look = read({
    description: 'shows what was filed',
    output: z.object({ filed: z.number() }),
    run: () => ({ filed: 1 }),
  });
  // a loose apply.output beside a closed plan.output: the real answer would hold fields
  // plan.output never checked
  const loose = effect({
    description: 'files a name',
    plan: { output: z.object({ name: z.string() }), run: () => ({ name: 'a' }) },
    apply: {
      // @ts-expect-error apply.output takes no other fields, as a tool without types gives it
      output: z.looseObject({ id: z.string() }),
      run: () => ({ id: 'b' }),
      verify: () => look.step(),
    },
  });
  const typed = effect({
    description: 'files a tag',
    plan: { output: z.object({ tag: z.string() }), run: () => ({ tag: 'a' }) },
    apply: {
      // @ts-expect-error apply.output takes no other fields, as a tool without types gives it
      output: z.object({ id: z.string() }).catchall(z.string()),
      run: () => ({ id: 'b' }),
      verify: () => look.step(),
    },
  });
  const strict = effect({
    description: 'files a code',
    plan: { output: z.object({ code: z.string() }), run: () => ({ code: 'a' }) },
    apply: {
      output: z.strictObject({ id: z.string() }),
      run: () => ({ id: 'b' }),
      verify: () => look.step(),
    },
  });
  // a loose plan.output beside apply: plan could answer a field of apply.output with another type
  const wide = effect({
    description: 'files a wide name',
    plan: { output: z.looseObject({ name: z.string() }), run: () => ({ name: 'a' }) },
    apply: {
      // @ts-expect-error plan.output takes no other fields, as a tool without types gives it
      output: z.object({ id: z.string() }),
      run: () => ({ id: 'b' }),
      verify: () => look.step(),
    },
  });
  const drafted = effect({
    description: 'drafts a name',
    plan: { output: z.looseObject({ name: z.string() }), run: () => ({ name: 'a' }) },
  });
  // a catchall takes other fields as a loose object does
  const caught = effect({
    description: 'files a caught name',
    plan: {
      output: z.object({ name: z.string() }).catchall(z.string()),
      run: () => ({ name: 'a' }),
    },
    apply: {
      // @ts-expect-error plan.output takes no other fields, as a tool without types gives it
      output: z.strictObject({ id: z.string() }),
      run: () => ({ id: 'b' }),
      verify: () => look.step(),
    },
  });
  // both mistakes at once: no apply.output, and a loose plan.output beside apply
  const unapplied = effect({
    description: 'files a name without apply.output',
    plan: { output: z.looseObject({ name: z.string() }), run: () => ({ name: 'a' }) },
    // @ts-expect-error apply declares output, as a tool without types gives it
    apply: { run: () => ({ id: 'b' }), verify: () => look.step() },
  });
  const open = tool({
    name: 'open',
    version: '0.1.0',
    description: 'files',
    commands: { look, loose, typed, strict, wide, drafted, caught, unapplied },
  });
  const { exitCode, stdout } = await run(open, []);
  const issues = answerIn(stdout, z.unknown()).issues?.map(i => [i.code, i.message]);
  const other =
    'declares other fields in apply.output, which join those of plan.output into one answer';
  const beside =
    'declares other fields in plan.output beside apply, which join those of apply.output into one answer';
  assert.deepEqual(
    [exitCode, issues],
    [
      2,
      [
        ['DECLARATION', `open loose ${other}`],
        ['DECLARATION', `open typed ${other}`],
        ['DECLARATION', `open wide ${beside}`],
        ['DECLARATION', `open caught ${beside}`],
        [
          'DECLARATION',
          'open unapplied has apply and no apply.output, the schema of what apply adds',
        ],
        ['DECLARATION', `open unapplied ${beside}`],
      ],
    ],
  );
});
