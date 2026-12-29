import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { RefusalError } from '@honeyglass/adx/utils';
import type { Refusal } from '@honeyglass/utils/ts';
import { code, failed, read, Refused, schema, step, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const refusal = (kind: Refusal['kind']): Refusal => ({
  kind,
  step: 'greet',
  reason: 'the greeting failed',
  next: 'tell the person',
  state: 'Nothing was greeted.',
});

const answering = <OutputSchema extends z.ZodType>(
  output: OutputSchema,
  run: () => z.input<OutputSchema>,
) => read({ description: 'answers', input: z.object({}), example: {}, output, run });

const throwing = (error: Error) =>
  answering(z.object({}), () => {
    throw error;
  });

const noFormal = code('NO_FORMAL_GREETING', 'fix', 'Greet casually');

const atPart = noFormal
  .at(['people', 1, 'lang'], 'Esperanto has no formal greeting')
  .next(schema.step('greet'));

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
    }),
    crash: throwing(new TypeError('boom')),
    busy: throwing(failed('Nothing was greeted.', new RefusalError(refusal('retry')))),
    broken: throwing(new RefusalError(refusal('bug'))),
    shut: throwing(new RefusalError(refusal('blocked'))),
    returned: answering(z.object({}), () =>
      // @ts-expect-error answering takes no refusal, as a tool without types returns it
      failed('Nothing was greeted.', new RefusalError(refusal('retry'))),
    ),
    unsaid: throwing(failed('', new TypeError('boom'))),
    part: throwing(new Refused(refusal('fix'), [atPart])),
    twofold: throwing(
      new Refused(refusal('fix'), [atPart, noFormal.issue('Klingon has no formal greeting')]),
    ),
    stepped: throwing(new Refused(refusal('fix'), [atPart.next(step('ask the person'))])),
    empty: answering(z.object({}), () => ({})),
    controlled: answering(z.object({ greeting: z.string() }), () => ({
      greeting: 'Hello, Ada\u001b[2J\u0007\u009b!',
    })),
    nothing: answering(z.undefined(), () => undefined),
    blank: answering(z.string(), () => ''),
    untold: read({
      description: 'tells nothing',
      input: z.object({}),
      example: {},
      output: z.object({ greeting: z.string() }),
      run: () => ({ greeting: 'Hello, Ada!' }),
      text: () => '',
    }),
    verse: answering(z.object({ text: z.string() }), () => ({ text: 'one\ntwo\u001b[2J' })),
    noisy: answering(z.object({ done: z.boolean() }), () => {
      console.log('debug');
      console.error('working');
      return { done: true };
    }),
  },
});

test('a success answers the seven keys: code OK, action none, nothing changed', async () => {
  const ran = await run(hello, ['greet', '--name', 'Ada']);
  assert.deepEqual(ran, {
    exitCode: 0,
    stdout:
      '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
      '"result":{"greeting":"Hello, Ada!"},"issues":[],"next":[]}\n',
    stderr: '',
  });
});

const HEAD = 'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n';

test('a call at a terminal prints the head, then the result, one field on a line', async () => {
  const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], { tty: true });
  assert.equal(exitCode, 0);
  assert.equal(stdout, `${HEAD}\nresult:\n  greeting  Hello, Ada!\n`);
});

test('a result without fields prints as its JSON, and no result or one whose text is empty prints no block, while its JSON keeps it', async () => {
  assert.equal((await run(hello, ['empty'], { tty: true })).stdout, `${HEAD}\nresult:\n  {}\n`);
  assert.equal((await run(hello, ['nothing'], { tty: true })).stdout, HEAD);
  assert.equal((await run(hello, ['blank'], { tty: true })).stdout, HEAD);
  assert.equal((await run(hello, ['untold'], { tty: true })).stdout, HEAD);
  assert.equal(answerIn((await run(hello, ['blank'])).stdout, z.string()).result, '');
});

test('a refusal prints the head, then its issues, each with its steps', async () => {
  const { stdout } = await run(hello, ['part'], { tty: true });
  assert.equal(
    stdout,
    [
      'ok      false',
      'code    REFUSED',
      'action  fix',
      'state   Nothing was greeted.',
      '',
      'issues:',
      '  code     NO_FORMAL_GREETING',
      '  path     people.1.lang',
      '  message  Esperanto has no formal greeting',
      '  hint     Greet casually',
      '  next:',
      '    description  shows the schema of greet',
      '    command      hello schema greet',
      '',
    ].join('\n'),
  );
});

test('two issues stand one empty line apart, and an issue without a path prints no path', async () => {
  const { stdout } = await run(hello, ['twofold'], { tty: true });
  assert.equal(
    stdout.slice(stdout.indexOf('issues:\n')),
    [
      'issues:',
      '  code     NO_FORMAL_GREETING',
      '  path     people.1.lang',
      '  message  Esperanto has no formal greeting',
      '  hint     Greet casually',
      '  next:',
      '    description  shows the schema of greet',
      '    command      hello schema greet',
      '',
      '  code     NO_FORMAL_GREETING',
      '  message  Klingon has no formal greeting',
      '  hint     Greet casually',
      '',
    ].join('\n'),
  );
});

test('an issue with two steps prints both under its next, in their order', async () => {
  const { stdout } = await run(hello, ['stepped'], { tty: true });
  assert.equal(
    stdout.slice(stdout.indexOf('  next:\n')),
    [
      '  next:',
      '    description  shows the schema of greet',
      '    command      hello schema greet',
      '',
      '    description  ask the person',
      '',
    ].join('\n'),
  );
});

test('every line of a result stands in its block, and no control character leaves', async () => {
  const { stdout } = await run(hello, ['verse'], { tty: true });
  assert.equal(stdout, `${HEAD}\nresult:\n  text  one\n  two\\u{1b}[2J\n`);
});

test('a success without a result answers null, never no key', async () => {
  assert.equal(
    (await run(hello, ['nothing'])).stdout,
    '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
      '"result":null,"issues":[],"next":[]}\n',
  );
});

test('a refusal, a bug and an unknown command answer the same seven keys', async () => {
  const keys = ['ok', 'code', 'action', 'state', 'result', 'issues', 'next'];
  for (const [argv, action, exitCode] of [
    [['nope'], 'fix', 1],
    [['busy'], 'retry', 1],
    [['crash'], 'bug', 2],
  ] as const) {
    const ran = await run(hello, argv);
    const answer = JSON.parse(ran.stdout);
    assert.deepEqual(Object.keys(answer), keys);
    assert.deepEqual(
      [answer.ok, answer.code, answer.action, answer.result, answer.next, ran.exitCode],
      [false, 'REFUSED', action, null, [], exitCode],
    );
  }
});

test('the text form escapes control characters, the JSON keeps them', async () => {
  const argv = ['controlled'];
  const { stdout } = await run(hello, argv, { tty: true });
  assert.equal(stdout, `${HEAD}\nresult:\n  greeting  Hello, Ada\\u{1b}[2J\\u{7}\\u{9b}!\n`);
  const piped = answerIn((await run(hello, argv)).stdout, z.object({ greeting: z.string() }));
  assert.equal(piped.result?.greeting, 'Hello, Ada\u001b[2J\u0007\u009b!');
});

test('a bug in a handler is INTERNAL_ERROR with action bug and exit code 2, named on stderr', async () => {
  const { exitCode, stdout, stderr } = await run(hello, ['crash']);
  const answer = answerIn(stdout, z.unknown());
  assert.equal(exitCode, 2);
  assert.equal(answer.ok, false);
  assert.equal(answer.action, 'bug');
  assert.deepEqual(
    answer.issues.map(i => i.code),
    ['INTERNAL_ERROR'],
  );
  assert.match(stderr, /TypeError: boom/);
});

test('a refusal a handler throws or returns is answered by its action', async () => {
  const cases = [
    { command: 'busy', exitCode: 1, action: 'retry' },
    { command: 'returned', exitCode: 1, action: 'retry' },
    { command: 'broken', exitCode: 2, action: 'bug' },
    { command: 'shut', exitCode: 1, action: 'ask' },
  ];
  for (const expected of cases) {
    const { exitCode, stdout } = await run(hello, [expected.command]);
    const answer = answerIn(stdout, z.unknown());
    assert.deepEqual(
      {
        command: expected.command,
        exitCode,
        action: answer.action,
        state: answer.state,
        ok: answer.ok,
      },
      { ...expected, state: 'Nothing was greeted.', ok: false },
    );
  }
  const broken = answerIn((await run(hello, ['broken'])).stdout, z.unknown());
  assert.deepEqual(broken.issues, [
    { code: 'INTERNAL_ERROR', message: 'the greeting failed', hint: 'tell the person', next: [] },
  ]);
});

test('a refusal without a state says what it left is not known, in JSON and as text', async () => {
  const state = 'The call stopped at an error; what it changed before is not known.';
  assert.equal(answerIn((await run(hello, ['unsaid'])).stdout, z.unknown()).state, state);
  const { stdout } = await run(hello, ['unsaid'], { tty: true });
  assert.equal(stdout.split('\n')[3], `state   ${state}`);
});

test('an issue answers its path with dots and its step whole, in next', async () => {
  const { stdout } = await run(hello, ['part']);
  const [issue] = answerIn(stdout, z.unknown()).issues;
  assert.deepEqual(issue, {
    code: 'NO_FORMAL_GREETING',
    path: 'people.1.lang',
    message: 'Esperanto has no formal greeting',
    hint: 'Greet casually',
    next: [{ description: 'shows the schema of greet', command: 'hello schema greet' }],
  });
});

test('what a handler writes with console stands before the answer in stdout and stderr', async () => {
  const { exitCode, stdout, stderr } = await run(hello, ['noisy']);
  assert.deepEqual(
    { exitCode, stdout, stderr },
    {
      exitCode: 0,
      stdout:
        'debug\n{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
        '"result":{"done":true},"issues":[],"next":[]}\n',
      stderr: 'working\n',
    },
  );
});

test('an unknown command is refused with exit code 1', async () => {
  const { exitCode, stdout } = await run(hello, ['grete']);
  const answer = answerIn(stdout, z.unknown());
  assert.equal(exitCode, 1);
  assert.equal(answer.action, 'fix');
  assert.deepEqual(
    answer.issues.map(i => i.code),
    ['UNKNOWN_COMMAND'],
  );
});

test('an input that fails the schema is refused before the handler runs', async () => {
  const { exitCode, stdout } = await run(hello, ['greet']);
  const answer = answerIn(stdout, z.unknown());
  assert.equal(exitCode, 1);
  assert.deepEqual(
    answer.issues.map(i => [i.code, i.path]),
    [['INVALID_INPUT', 'name']],
  );
});

test('run refuses a value that tool() did not make', async () => {
  const made = run({ main: async () => {} }, ['greet']);
  await assert.rejects(made, (error: unknown) => error instanceof RefusalError);
});
