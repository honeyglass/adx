// proto/hello2.ts as a program, with the answers of the guide's "Basics" that its data gives.
//
// hello2 keeps the guide's 42 languages, so its list of them has more than one page.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const HELLO2 = join(PROTO, 'hello2.ts');
const Items = z.object({ items: z.array(z.unknown()) });

const hello = (home: string, ...argv: string[]) => program(HELLO2, argv, { home });

test('lists the languages in an outline, page by page, and names the command for one', async t => {
  const home = await scratch(t);
  const Page = Items.extend({ total: z.number() });
  const listed = answerIn((await hello(home, 'languages')).stdout, Page);
  assert.deepEqual(
    [listed.result?.items[0], listed.result?.total],
    [{ code: 'ar', name: 'Arabic' }, 42],
  );
  assert.deepEqual(listed.next, [
    { description: 'the following page', command: 'hello languages --cursor 10' },
    { description: 'shows one language in full', command: 'hello language', requires: ['lang'] },
  ]);
  const second = answerIn((await hello(home, 'languages', '--cursor', '10')).stdout, Page);
  assert.equal(second.next[0]?.command, 'hello languages --cursor 20');
  const named = answerIn((await hello(home, 'languages', '--fields', 'code,formal')).stdout, Items);
  assert.deepEqual(named.result?.items[0], { code: 'ar', formal: 'As-salamu alaykum' });
  const Values = z.object({ values: z.array(z.object({ value: z.string() })) });
  const fields = answerIn((await hello(home, 'languages', '--fields')).stdout, Values);
  assert.deepEqual(
    fields.result?.values.map(v => v.value),
    ['code', 'name', 'hello', 'formal'],
  );
});

test('the start leads to a first friend, and a new friend to a greeting', async t => {
  const home = await scratch(t);
  const start = answerIn((await hello(home)).stdout, z.unknown());
  assert.deepEqual(start.next?.[0], {
    description: 'remembers a friend',
    command: 'hello friends add',
    requires: ['name', 'lang'],
  });
  const added = await hello(home, 'friends', 'add', '--name', 'bob', '--lang', 'de');
  assert.deepEqual(answerIn(added.stdout, z.unknown()).next?.[0], {
    description: 'greets one person',
    command: 'hello greet --lang de',
    requires: ['name'],
  });
});

test('a refusal names the language that has no formal greeting', async t => {
  const home = await scratch(t);
  const argv = ['greet', '--name', 'Ada', '--lang', 'eo', '--style', 'formal'];
  const { exitCode, stdout } = await hello(home, ...argv);
  assert.equal(exitCode, 1);
  assert.equal(
    answerIn(stdout, z.unknown()).issues[0]?.next[0]?.command,
    'hello language --lang eo',
  );
});

test('a data directory moved by its variable rides along in the next step', async t => {
  const home = await scratch(t);
  const moved = join(home, 'h');
  await mkdir(moved);
  const argv = ['friends', 'add', '--name', 'eve', '--lang', 'de'];
  const { stdout } = await program(HELLO2, argv, { home, env: { HELLO_HOME: moved } });
  assert.equal(
    answerIn(stdout, z.unknown()).next?.[0]?.command,
    `hello greet --lang de --home ${moved}`,
  );
});

test('the schema says what each action asks, and every code', async t => {
  const home = await scratch(t);
  const Schema = z.object({
    actions: z.object({ ask: z.object({ exitCode: z.number() }) }),
    codes: z.array(z.object({ code: z.string(), action: z.string() })),
  });
  const { exitCode, stdout } = await hello(home, 'schema');
  const schema = answerIn(stdout, Schema).result;
  assert.equal(exitCode, 0);
  assert.equal(schema?.actions.ask.exitCode, 1);
  assert.deepEqual(schema?.codes[0], { code: 'UNKNOWN_COMMAND', action: 'fix' });
});
