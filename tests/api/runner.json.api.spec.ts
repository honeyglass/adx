import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { envDir, read, root, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string(), lang: z.enum(['en', 'de']).default('en') }),
  example: { name: 'Ada' },
  // a greeting of a megabyte is a large document, which a read declares
  output: z.object({ greeting: z.string() }),
  run: ({ name, lang }) => ({ greeting: `${lang === 'de' ? 'Hallo' : 'Hello'}, ${name}!` }),
});

const tagged = read({
  description: 'keeps tags',
  input: z.object({ tags: z.record(z.string(), z.string()) }),
  example: { tags: { team: 'web' } },
  output: z.object({ tags: z.record(z.string(), z.string()) }),
  run: ({ tags }) => ({ tags }),
});

const strict = read({
  description: 'greets, and takes no other field',
  input: z.strictObject({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ name: z.string() }),
  run: ({ name }) => ({ name }),
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets',
  commands: { greet, strict, tagged },
});

const HALLO = { greeting: 'Hallo, Ada!' };

const answerOf = async (...argv: string[]) => {
  const { exitCode, stdout } = await run(hello, argv);
  return { exitCode, ...answerIn(stdout, z.unknown()) };
};

test('--input takes its object after = as well', async () => {
  assert.deepEqual((await answerOf('greet', '--input={"name":"Ada","lang":"de"}')).result, HALLO);
});

test('a text that is no JSON object is refused', async () => {
  for (const text of ['{"name":', '["Ada"]', 'null', '"Ada"']) {
    const answer = await answerOf('greet', '--input', text);
    assert.deepEqual(
      [text, answer.exitCode, answer.issues?.map(i => [i.code, i.path])],
      [text, 1, [['INVALID_JSON', 'input']]],
    );
  }
});

test('a field of --input the schema does not name is refused once, never dropped', async () => {
  for (const command of ['greet', 'strict']) {
    const answer = await answerOf(command, '--input', '{"name":"Ada","nmae":"Bob"}');
    assert.deepEqual(
      answer.issues?.map(i => [i.code, i.path, i.next[0]?.command]),
      [['INVALID_INPUT', 'nmae', `hello schema ${command}`]],
    );
  }
});

test('--json is no option of adx, so a field and a root may take the name json', async () => {
  const unknown = await answerOf('greet', '--name', 'Ada', '--json', '{}');
  assert.deepEqual(
    unknown.issues?.map(i => [i.code, i.path]),
    [['UNKNOWN_OPTION', 'json']],
  );
  const echo = read({
    description: 'answers its field json',
    input: z.object({ json: z.string() }),
    example: { json: 'a' },
    output: z.object({ json: z.string() }),
    run: ({ json }) => ({ json }),
  });
  const named = tool({ name: 'named', version: '0', description: 'x', commands: { echo } });
  const field = answerIn((await run(named, ['echo', '--json', 'a'])).stdout, z.unknown());
  assert.deepEqual(field.result, { json: 'a' });
  const look = read({ description: 'answers nothing', output: z.object({}), run: () => ({}) });
  const data = root('json', envDir('ROOTED_JSON'), { description: 'holds the data' });
  const rooted = tool({
    name: 'rooted',
    version: '0',
    description: 'x',
    roots: [data],
    commands: { look },
  });
  const help = answerIn((await run(rooted, ['look', '--help'])).stdout, z.unknown());
  const { options } = z
    .object({ options: z.array(z.object({ option: z.string() })) })
    .parse(help.result);
  assert.ok(options.some(option => option.option === '--json'));
});

test('--input without a value is refused', async () => {
  const answer = await answerOf('greet', '--input');
  assert.deepEqual(
    answer.issues?.map(i => [i.code, i.path]),
    [['MISSING_VALUE', 'input']],
  );
});

test('--input - reads the object from stdin, beside the options', async () => {
  const stdin = '{"name":"Ada","lang":"de"}';
  const piped = await run(hello, ['greet', '--input', '-'], { stdin });
  assert.deepEqual(answerIn(piped.stdout, z.unknown()).result, HALLO);
  const both = await run(hello, ['greet', '--name', 'Ada', '--input', '-'], {
    stdin: '{"lang":"de"}',
  });
  assert.deepEqual(answerIn(both.stdout, z.unknown()).result, HALLO);
});

test('--input - is refused when nothing is piped in, and when stdin holds no object', async () => {
  const cases = [
    { stdin: null, code: 'MISSING_INPUT' },
    { stdin: '', code: 'MISSING_INPUT' },
    { stdin: ' \n', code: 'MISSING_INPUT' },
    { stdin: '["Ada"]', code: 'INVALID_JSON' },
  ];
  for (const { stdin, code } of cases) {
    const { exitCode, stdout } = await run(hello, ['greet', '--input', '-'], { stdin });
    const answer = answerIn(stdout, z.unknown());
    assert.deepEqual(
      [code, exitCode, answer.issues?.map(i => [i.code, i.path])],
      [code, 1, [[code, 'input']]],
    );
  }
});

// '😀' is one character and two UTF-16 units, so a count of units would refuse the first call.
test('--input - takes stdin up to 1048576 characters, and refuses one more', async () => {
  const of = (length: number) => `{"name":"${'😀'.repeat(length - 11)}"}`;
  const atLimit = await run(hello, ['greet', '--input', '-'], { stdin: of(1_048_576) });
  assert.equal(atLimit.exitCode, 0);
  const above = await run(hello, ['greet', '--input', '-'], { stdin: of(1_048_577) });
  assert.deepEqual(
    answerIn(above.stdout, z.unknown()).issues?.map(i => [i.code, i.path]),
    [['INPUT_TOO_LARGE', 'input']],
  );
});

test('--help answers without reading stdin', async () => {
  const { exitCode, stdout } = await run(hello, ['greet', '--input', '-', '--help']);
  assert.equal(exitCode, 0);
  assert.equal(
    z.object({ command: z.string() }).parse(answerIn(stdout, z.unknown()).result).command,
    'hello greet',
  );
});

test('a key __proto__ is refused at any depth of the raw input, never dropped', async () => {
  const cases = [
    ['{"tags":{"__proto__":"x"}}', 'tags.__proto__'],
    ['{"tags":{},"__proto__":{}}', '__proto__'],
  ];
  for (const [json, path] of cases) {
    const answer = await answerOf('tagged', '--input', json ?? '');
    assert.deepEqual(
      [json, answer.exitCode, answer.issues?.map(i => [i.code, i.path])],
      [json, 1, [['INVALID_INPUT', path]]],
    );
  }
  const piped = await run(hello, ['tagged', '--input', '-'], {
    stdin: '{"tags":{"__proto__":"x"}}',
  });
  assert.deepEqual(
    answerIn(piped.stdout, z.unknown()).issues?.map(i => [i.code, i.path]),
    [['INVALID_INPUT', 'tags.__proto__']],
  );
});
