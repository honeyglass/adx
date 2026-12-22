import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: {
    greet: read({
      description: 'greets one person',
      input: z.object({ name: z.string() }),
      example: { name: 'Ada' },
      output: z.object({ greeting: z.string() }),
      run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
      text: result => result.greeting,
    }),
  },
});

const FORMS = [
  { value: 'text', description: 'text for a person' },
  { value: 'json', description: 'one JSON document for a program' },
];

test('--output forces the form of every call, whatever stdout is', async () => {
  const json = await run(hello, ['greet', '--name', 'Ada', '--output', 'json'], { tty: true });
  assert.equal(
    json.stdout,
    '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
      '"result":{"greeting":"Hello, Ada!"},"issues":[],"next":[]}\n',
  );
  const text = await run(hello, ['greet', '--name', 'Ada', '--output=text']);
  assert.equal(
    text.stdout,
    'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n\nresult:\n  Hello, Ada!\n',
  );
  const alone = await run(hello, ['--output', 'text']);
  assert.match(alone.stdout, /\nresult:\n {2}hello 0\.1\.0: greets people\n/);
  const schema = await run(hello, ['schema', '--output', 'json'], { tty: true });
  assert.equal(answerIn(schema.stdout, z.unknown()).ok, true);
  const refused = await run(hello, ['greet', '--output', 'json'], { tty: true });
  assert.deepEqual(
    answerIn(refused.stdout, z.unknown()).issues.map(i => i.code),
    ['INVALID_INPUT'],
  );
});

test('--output alone lists the two forms, and beside anything else is refused', async () => {
  for (const argv of [
    ['greet', '--name', 'Ada', '--output'],
    ['greet', '--output'],
  ]) {
    const beside = answerIn((await run(hello, argv)).stdout, z.unknown());
    assert.deepEqual(
      beside.issues.map(i => [i.code, i.path, i.values, i.next[0]?.command]),
      [['MISSING_VALUE', 'output', FORMS, 'hello --output']],
    );
  }
  const { exitCode, stdout } = await run(hello, ['--output']);
  assert.equal(exitCode, 0);
  assert.deepEqual(answerIn(stdout, z.unknown()).result, {
    option: 'output',
    values: FORMS,
  });
});

test('another form, or --output twice, is refused and never falls back', async () => {
  const other = await run(hello, ['greet', '--name', 'Ada', '--output', 'xml'], { tty: true });
  assert.equal(other.exitCode, 1);
  assert.match(other.stdout, /^ok {6}false\ncode {4}REFUSED\naction {2}fix\n/);
  const outside = answerIn((await run(hello, ['greet', '--output', 'xml'])).stdout, z.unknown());
  assert.deepEqual(
    outside.issues.map(i => [i.code, i.path, i.values, i.next[0]?.command]),
    [['NOT_IN_LIST', 'output', FORMS, 'hello --output']],
  );
  const twice = await run(hello, ['greet', '--output', 'json', '--output', 'text']);
  assert.deepEqual(
    answerIn(twice.stdout, z.unknown()).issues.map(i => [i.code, i.path]),
    [['REPEATED_OPTION', 'output']],
  );
});
