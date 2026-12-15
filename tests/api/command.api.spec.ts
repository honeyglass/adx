import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { RefusalError } from '@honeyglass/utils/ts';
import { code, effect, failed, list, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

const busy = read({
  description: 'waits for a busy server',
  input: z.object({}),
  example: {},
  output: z.object({}),
  run: () => {
    const refusal = { kind: 'retry', step: 'greet', reason: 'busy', next: 'wait' } as const;
    throw failed('Nothing was changed.', new RefusalError(refusal));
  },
});

const crash = read({
  description: 'breaks',
  input: z.object({}),
  example: {},
  output: z.object({}),
  run: () => {
    throw new TypeError('boom');
  },
});

tool({ name: 'hello', version: '0.1.0', description: 'greets', commands: { greet, busy, crash } });

test('invoke answers the object the tool prints', async () => {
  assert.deepEqual(await greet.invoke({ name: 'Ada' }), {
    ok: true,
    result: { greeting: 'Hello, Ada!' },
  });
});

test('invoke answers a refusal and a bug, and never rejects', async () => {
  const refused = await busy.invoke({});
  assert.deepEqual(
    [refused.ok, refused.action, refused.issues?.[0]?.code],
    [false, 'retry', 'INTERNAL_ERROR'],
  );
  const broke = await crash.invoke({});
  assert.deepEqual(
    [broke.ok, broke.action, broke.issues?.[0]?.code],
    [false, 'bug', 'INTERNAL_ERROR'],
  );
});

test('a read without output that answers a long list or a large document is a DECLARATION bug at that call', async () => {
  const sized = read({
    description: 'answers as much as asked',
    input: z.object({ items: z.number(), bytes: z.number() }),
    example: { items: 1, bytes: 1 },
    run: ({ items, bytes }) => ({
      items: Array.from({ length: items }, (_, i) => i),
      text: 'x'.repeat(bytes),
    }),
  });
  const typed = read({
    description: 'answers a long list it declares',
    output: z.object({ items: z.array(z.number()) }),
    run: () => ({ items: Array.from({ length: 60 }, (_, i) => i) }),
  });
  // invoke runs a command of the tool that lists it
  tool({ name: 'sized', version: '0.1.0', description: 'x', commands: { sized, typed } });
  const ask = async (items: number, bytes: number) => {
    const invoked = await sized.invoke({ items, bytes });
    return [invoked.ok, invoked.action, invoked.issues?.map(i => i.code)];
  };
  // fifty items and 8192 bytes are no long list and no large document yet
  assert.deepEqual(await ask(50, 7_000), [true, undefined, undefined]);
  assert.deepEqual(await ask(51, 1), [false, 'bug', ['DECLARATION']]);
  assert.deepEqual(await ask(1, 9_000), [false, 'bug', ['DECLARATION']]);
  assert.equal((await typed.invoke({})).ok, true);
});

test('a result outside its schema is a DECLARATION bug, and one that fits leaves as its schema parsed it', async () => {
  const said = {
    fit: { greeting: 'Hello' },
    extra: { greeting: 'Hello', extra: 1 },
    deep: { greeting: 'Hello', note: { text: 'x', extra: 1 } },
    short: { greeting: 'Hi' },
  };
  const greet = read({
    description: 'greets as asked',
    input: z.object({ say: z.enum(['fit', 'extra', 'deep', 'short']) }),
    example: { say: 'fit' },
    output: z.object({
      greeting: z.string().min(3),
      note: z.object({ text: z.string() }).optional(),
    }),
    run: ({ say }) => said[say],
  });
  const counted = read({
    description: 'counts',
    output: z.object({
      count: z.string().transform(s => s.length),
      seen: z.boolean().default(false),
    }),
    run: () => ({ count: 'abc' }),
  });
  const extra = { code: 'a', extra: 1 };
  const codes = list({
    description: 'lists the codes',
    item: z.object({ code: z.string() }),
    key: 'code',
    fields: [],
    run: () => ({ items: [extra] }),
  });
  const applies: string[] = [];
  const file = effect({
    description: 'files a name',
    input: z.object({ name: z.string(), wrong: z.enum(['plan', 'apply']).optional() }),
    example: { name: 'a' },
    output: z.object({ name: z.string() }),
    applied: z.object({ id: z.string() }),
    plan: ({ name, wrong }) => (wrong === 'plan' ? { name, extra: 1 } : { name }),
    apply: ({ name, wrong }) => {
      applies.push(name);
      return wrong === 'apply' ? { id: name, extra: 1 } : { id: name };
    },
    verify: () => greet.step(),
  });
  const checked = tool({
    name: 'checked',
    version: '0.1.0',
    description: 'checks results',
    commands: { greet, counted, codes, file },
  });
  const refusal = async (...argv: string[]) => {
    const { exitCode, stdout } = await run(checked, argv);
    const { action, issues, state } = answerIn(stdout, z.unknown());
    return [exitCode, action, issues?.map(i => i.code), state, issues?.map(i => i.message)];
  };
  const unchanged = 'Nothing was changed.';
  const outside = 'checked greet answered a result outside its output';
  const refused: [string, string][] = [
    ['extra', `${outside}, at extra: output declares no field extra`],
    ['deep', `${outside}, at note.extra: output declares no field extra`],
    ['short', `${outside}, at greeting: Too small: expected string to have >=3 characters`],
  ];
  for (const [say, message] of refused) {
    assert.deepEqual(await refusal('greet', '--say', say), [
      2,
      'bug',
      ['DECLARATION'],
      unchanged,
      [message],
    ]);
  }
  // the check runs before --fields cuts, so a cut that would drop the key refuses all the same
  assert.deepEqual(await refusal('greet', '--say', 'extra', '--fields', 'greeting'), [
    2,
    'bug',
    ['DECLARATION'],
    unchanged,
    [`${outside}, at extra: output declares no field extra`],
  ]);
  const invoked = await greet.invoke({ say: 'extra' });
  assert.deepEqual(
    [invoked.ok, invoked.action, invoked.issues?.map(i => i.message)],
    [false, 'bug', [`${outside}, at extra: output declares no field extra`]],
  );
  const fit = await run(checked, ['greet', '--say', 'fit']);
  assert.deepEqual(
    [fit.exitCode, answerIn(fit.stdout, z.unknown()).result],
    [0, { greeting: 'Hello' }],
  );
  const count = await run(checked, ['counted']);
  assert.deepEqual(answerIn(count.stdout, z.unknown()).result, { count: 3, seen: false });
  assert.deepEqual(await refusal('codes'), [
    2,
    'bug',
    ['DECLARATION'],
    unchanged,
    [
      'checked codes answered a result outside its item, at items.0.extra: item declares no field extra',
    ],
  ]);
  assert.deepEqual(await refusal('file', '--name', 'a', '--wrong', 'plan'), [
    2,
    'bug',
    ['DECLARATION'],
    unchanged,
    ['checked file answered a result outside its output, at extra: output declares no field extra'],
  ]);
  assert.deepEqual(applies, []);
  assert.deepEqual(await refusal('file', '--name', 'b', '--wrong', 'apply'), [
    2,
    'bug',
    ['DECLARATION'],
    'The call stopped at an error; what it changed before is not known.',
    [
      'checked file answered a result outside its applied, at extra: applied declares no field extra',
    ],
  ]);
  assert.deepEqual(applies, ['b']);
});

const taken = code('NAME_TAKEN', 'fix', 'Pick another name');

const sent: string[] = [];

const add = effect({
  description: 'remembers a friend',
  input: z.object({ name: z.string() }),
  example: { name: 'ada' },
  output: z.object({ name: z.string() }),
  applied: z.object({ id: z.string() }),
  plan: ({ name }, { refuse }) => (name === 'bob' ? refuse(taken.at('name')) : { name }),
  apply: ({ name }, { planned }) => {
    sent.push(name);
    return { id: `${planned.name}-1` };
  },
  verify: () => note.step(),
});

const note = effect({
  description: 'notes a word',
  input: z.object({ word: z.string() }),
  example: { word: 'hi' },
  output: z.object({ word: z.string() }),
  plan: ({ word }) => ({ word }),
  text: result => `noted ${result.word}`,
});

const odd = (planned: unknown) =>
  effect({
    description: 'plans no object',
    plan: () => planned,
    apply: () => {
      sent.push('odd');
      return { id: 1 };
    },
    verify: () => note.step(),
  });

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { friends: { add }, note, text: odd('str'), list: odd(['a']) },
});

const REAL_RUN = { description: 'remembers a friend', command: 'hello friends add --name ada' };

test('a dry run answers the plan, applies nothing, and names the call for real', async () => {
  sent.length = 0;
  const { exitCode, stdout } = await run(hello, ['friends', 'add', '--name', 'ada', '--dry-run']);
  assert.equal(exitCode, 0);
  const next = JSON.stringify([REAL_RUN]);
  assert.equal(stdout, `{"ok":true,"applied":false,"result":{"name":"ada"},"next":${next}}\n`);
  assert.deepEqual(sent, []);
});

test('the real run answers the plan plus what apply returns', async () => {
  sent.length = 0;
  const { stdout } = await run(hello, ['friends', 'add', '--name', 'ada']);
  assert.equal(stdout, '{"ok":true,"applied":true,"result":{"name":"ada","id":"ada-1"}}\n');
  assert.deepEqual(sent, ['ada']);
});

test('a refusal in plan stops the call before apply', async () => {
  sent.length = 0;
  const { exitCode, stdout } = await run(hello, ['friends', 'add', '--name', 'bob']);
  const answer = answerIn(stdout, z.unknown());
  assert.equal(exitCode, 1);
  assert.deepEqual(
    answer.issues?.map(i => [i.code, i.path]),
    [['NAME_TAKEN', 'name']],
  );
  assert.deepEqual(sent, []);
});

test('invoke runs a dry run when asked to', async () => {
  sent.length = 0;
  assert.deepEqual(await add.invoke({ name: 'ada' }, { dryRun: true }), {
    ok: true,
    applied: false,
    result: { name: 'ada' },
    next: [REAL_RUN],
  });
  assert.deepEqual(sent, []);
});

test('at a terminal, an effect prints its text and whether it applied', async () => {
  const { stdout } = await run(hello, ['note', '--word', 'hi'], { tty: true });
  assert.equal(stdout, 'noted hi\napplied  true\n');
  const fields = await run(hello, ['friends', 'add', '--name', 'ada', '--dry-run'], { tty: true });
  assert.equal(
    fields.stdout,
    'name     ada\napplied  false\n\nNext:\n  hello friends add --name ada   remembers a friend\n',
  );
});

test('with apply, a plan that answers no object is a DECLARATION error before apply runs', async () => {
  sent.length = 0;
  for (const argv of [['text'], ['text', '--dry-run'], ['list']]) {
    const { exitCode, stdout } = await run(hello, argv);
    const issues = answerIn(stdout, z.unknown()).issues?.map(i => i.code);
    assert.deepEqual([argv, exitCode, issues], [argv, 2, ['DECLARATION']]);
  }
  assert.deepEqual(sent, []);
});
