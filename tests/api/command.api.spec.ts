import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { RefusalError } from '@honeyglass/utils/ts';
import { code, effect, failed, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

const busy = read({
  description: 'waits for a busy server',
  input: z.object({}),
  example: {},
  run: () => {
    const refusal = { kind: 'retry', step: 'greet', reason: 'busy', next: 'wait' } as const;
    throw failed('Nothing was changed.', new RefusalError(refusal));
  },
});

const crash = read({
  description: 'breaks',
  input: z.object({}),
  example: {},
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

const taken = code('NAME_TAKEN', 'fix', 'Pick another name');

const sent: string[] = [];

const add = effect({
  description: 'remembers a friend',
  input: z.object({ name: z.string() }),
  example: { name: 'ada' },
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
