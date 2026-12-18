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

test('an effect with applied and no apply, beside an output that is no object, or with a key in both, or a command without output or item, or an apply without applied, is a DECLARATION error at startup', async () => {
  // @ts-expect-error an effect with applied has apply, as a tool without types gives it
  const set = effect({
    description: 'sets one id',
    output: z.object({ id: z.string() }),
    applied: z.object({ id: z.string() }),
    plan: () => ({ id: 'a' }),
  });
  const put = effect({
    description: 'puts the ids',
    output: z.array(z.string()),
    applied: z.object({ id: z.string() }),
    plan: () => ['a'],
    apply: () => ({ id: 'b' }),
    verify: () => set.step(),
  });
  const twice = effect({
    description: 'files one id twice',
    output: z.object({ id: z.string(), name: z.string() }),
    applied: z.object({ id: z.string(), url: z.string() }),
    plan: () => ({ id: 'a', name: 'A' }),
    apply: () => ({ id: 'b', url: 'https://example.com/b' }),
    verify: () => set.step(),
  });
  // @ts-expect-error a read declares output, as a tool without types gives it
  const bare = read({ description: 'shows nothing declared', run: () => ({ id: 'a' }) });
  // @ts-expect-error an effect declares output, as a tool without types gives it
  const blank = effect({ description: 'plans nothing declared', plan: () => ({ id: 'a' }) });
  // @ts-expect-error an effect with apply declares applied, as a tool without types gives it
  const sent = effect({
    description: 'sends an id',
    output: z.object({ name: z.string() }),
    plan: () => ({ name: 'A' }),
    apply: () => ({ id: 'b' }),
    verify: () => set.step(),
  });
  // applied and apply beside no output: the one issue is the missing output
  // @ts-expect-error an effect declares output, as a tool without types gives it
  const added = effect({
    description: 'adds an id to nothing declared',
    applied: z.object({ id: z.string() }),
    plan: () => ({}),
    apply: () => ({ id: 'b' }),
    verify: () => set.step(),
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
        ['DECLARATION', 'kept set has applied and no apply, whose answer applied declares'],
        [
          'DECLARATION',
          "kept put has applied, and its output is no z.object(), which apply's fields join",
        ],
        [
          'DECLARATION',
          'kept twice declares id in output and in applied, which join into one answer',
        ],
        ['DECLARATION', 'kept sent has apply and no applied, the schema of what apply adds'],
        ['DECLARATION', 'kept bare has no output, the schema of its answer'],
        ['DECLARATION', 'kept blank has no output, the schema of its answer'],
        ['DECLARATION', 'kept added has no output, the schema of its answer'],
        ['DECLARATION', 'kept rows has no item, the schema of each item'],
      ],
    ],
  );
});

test('an effect whose applied, or whose output beside apply, takes other fields is a DECLARATION error at startup; a strict applied, and a loose output without apply, are not', async () => {
  const look = read({
    description: 'shows what was filed',
    output: z.object({ filed: z.number() }),
    run: () => ({ filed: 1 }),
  });
  // a loose applied beside a closed output: the real answer would hold fields output never checked
  const loose = effect({
    description: 'files a name',
    output: z.object({ name: z.string() }),
    applied: z.looseObject({ id: z.string() }),
    plan: () => ({ name: 'a' }),
    apply: () => ({ id: 'b' }),
    verify: () => look.step(),
  });
  const typed = effect({
    description: 'files a tag',
    output: z.object({ tag: z.string() }),
    applied: z.object({ id: z.string() }).catchall(z.string()),
    plan: () => ({ tag: 'a' }),
    apply: () => ({ id: 'b' }),
    verify: () => look.step(),
  });
  const strict = effect({
    description: 'files a code',
    output: z.object({ code: z.string() }),
    applied: z.strictObject({ id: z.string() }),
    plan: () => ({ code: 'a' }),
    apply: () => ({ id: 'b' }),
    verify: () => look.step(),
  });
  // a loose output beside apply: plan could answer a field of applied with another type
  const wide = effect({
    description: 'files a wide name',
    output: z.looseObject({ name: z.string() }),
    applied: z.object({ id: z.string() }),
    plan: () => ({ name: 'a' }),
    apply: () => ({ id: 'b' }),
    verify: () => look.step(),
  });
  const drafted = effect({
    description: 'drafts a name',
    output: z.looseObject({ name: z.string() }),
    plan: () => ({ name: 'a' }),
  });
  // a catchall takes other fields as a loose object does
  const caught = effect({
    description: 'files a caught name',
    output: z.object({ name: z.string() }).catchall(z.string()),
    applied: z.strictObject({ id: z.string() }),
    plan: () => ({ name: 'a' }),
    apply: () => ({ id: 'b' }),
    verify: () => look.step(),
  });
  // both mistakes at once: no applied, and a loose output beside apply
  // @ts-expect-error an effect with apply declares applied, as a tool without types gives it
  const unapplied = effect({
    description: 'files a name without applied',
    output: z.looseObject({ name: z.string() }),
    plan: () => ({ name: 'a' }),
    apply: () => ({ id: 'b' }),
    verify: () => look.step(),
  });
  const open = tool({
    name: 'open',
    version: '0.1.0',
    description: 'files',
    commands: { look, loose, typed, strict, wide, drafted, caught, unapplied },
  });
  const { exitCode, stdout } = await run(open, []);
  const issues = answerIn(stdout, z.unknown()).issues?.map(i => [i.code, i.message]);
  const other = 'declares other fields in applied, which join those of output into one answer';
  const beside =
    'declares other fields in output beside apply, which join those of applied into one answer';
  assert.deepEqual(
    [exitCode, issues],
    [
      2,
      [
        ['DECLARATION', `open loose ${other}`],
        ['DECLARATION', `open typed ${other}`],
        ['DECLARATION', `open wide ${beside}`],
        ['DECLARATION', `open caught ${beside}`],
        ['DECLARATION', 'open unapplied has apply and no applied, the schema of what apply adds'],
        ['DECLARATION', `open unapplied ${beside}`],
      ],
    ],
  );
});
