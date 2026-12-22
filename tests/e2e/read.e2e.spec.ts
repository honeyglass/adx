// proto/examples/read.ts as a program, with the answers of the guide's "A command that reads".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const READ = join(PROTO, 'examples', 'read.ts');
const HALLO =
  '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
  '"result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}\n';

const hello = (home: string, ...argv: string[]) => program(READ, argv, { home });

const piped = (home: string, stdin: string | Uint8Array) =>
  program(READ, ['greet', '--input', '-'], { home, stdin });

const codeOf = (stdout: string) => answerIn(stdout, z.unknown()).issues.map(i => i.code);

test('takes the input through stdin with --input -', async t => {
  const home = await scratch(t);
  assert.equal((await piped(home, '{"name":"Ada","lang":"de"}')).stdout, HALLO);
});

test('refuses an empty pipe and bytes that are no UTF-8', async t => {
  const home = await scratch(t);
  assert.deepEqual(codeOf((await piped(home, '')).stdout), ['MISSING_INPUT']);
  const latin1 = Uint8Array.from([...Buffer.from('{"name":"'), 0xe9, ...Buffer.from('"}')]);
  assert.deepEqual(codeOf((await piped(home, latin1)).stdout), ['INVALID_JSON']);
});

// '😀' is one character, four bytes and two UTF-16 units, so a count of either refuses the first.
test('takes stdin up to 1048576 characters, and refuses one more', async t => {
  const home = await scratch(t);
  const of = (length: number) => `{"name":"${'😀'.repeat(length - 11)}"}`;
  // the input at the limit passes
  const limit = await piped(home, of(1_048_576));
  assert.deepEqual([limit.exitCode, codeOf(limit.stdout)], [0, []]);
  assert.deepEqual(codeOf((await piped(home, of(1_048_577))).stdout), ['INPUT_TOO_LARGE']);
});

test('takes the input from options, --input or both', async t => {
  const home = await scratch(t);
  assert.equal((await hello(home, 'greet', '--name', 'Ada', '--lang', 'de')).stdout, HALLO);
  assert.equal((await hello(home, 'greet', '--input', '{"name":"Ada","lang":"de"}')).stdout, HALLO);
  assert.equal(
    (await hello(home, 'greet', '--name', 'Ada', '--input', '{"lang":"de"}')).stdout,
    HALLO,
  );
  const twice = await hello(home, 'greet', '--name', 'Ada', '--input', '{"name":"Bob"}');
  assert.equal(twice.exitCode, 1);
  assert.equal(answerIn(twice.stdout, z.unknown()).issues[0]?.code, 'REPEATED_OPTION');
});

test('lists the values of an option, and refuses one outside', async t => {
  const home = await scratch(t);
  const Values = z.object({ values: z.array(z.object({ value: z.string() })) });
  const listed = answerIn((await hello(home, 'greet', '--lang')).stdout, Values);
  assert.deepEqual(
    listed.result?.values.map(v => v.value),
    ['en', 'de', 'eo'],
  );
  const outside = await hello(home, 'greet', '--name', 'Ada', '--lang', 'xx');
  const issue = answerIn(outside.stdout, z.unknown()).issues[0];
  assert.equal(outside.exitCode, 1);
  assert.deepEqual(
    [issue?.code, issue?.values?.map(v => v.value), issue?.next[0]?.command],
    ['NOT_IN_LIST', ['en', 'de', 'eo'], 'hello greet --name Ada --lang'],
  );
});

test('shows the input it accepts as JSON Schema', async t => {
  const home = await scratch(t);
  const { exitCode, stdout } = await hello(home, 'schema', 'greet');
  const Input = z.object({
    required: z.array(z.string()),
    properties: z.object({ lang: z.object({ enum: z.array(z.string()) }) }),
  });
  const input = answerIn(stdout, z.object({ input: Input })).result?.input;
  assert.equal(exitCode, 0);
  assert.deepEqual(input?.required, ['name']);
  assert.deepEqual(input?.properties.lang.enum, ['en', 'de', 'eo']);
});
