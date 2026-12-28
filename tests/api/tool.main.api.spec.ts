import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { text } from 'node:stream/consumers';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';
import { program, scratch } from '../utils/program.ts';

const LOST = fileURLToPath(new URL('../fixtures/lost.program.ts', import.meta.url));
const CHATTY = fileURLToPath(new URL('../fixtures/chatty.program.ts', import.meta.url));
const DECODED = fileURLToPath(new URL('../fixtures/decoded.program.ts', import.meta.url));

const TIMEOUT_MS = 10_000;

async function afterAnswer(command: string, home: string) {
  const env = { PATH: process.env.PATH, HOME: home };
  const options = { cwd: home, env, timeout: TIMEOUT_MS, killSignal: 'SIGKILL' as const };
  const child = spawn(process.execPath, [LOST, command], options);
  const stderr = text(child.stderr);
  const closed = once(child, 'close');
  let stdout = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk: string) => {
    if (stdout.endsWith('\n') === false && (stdout + chunk).endsWith('\n'))
      child.stdin.write('go\n');
    stdout += chunk;
  });
  const [exitCode, signal] = await closed;
  assert.equal(signal, null, `lost ${command} ran past ${TIMEOUT_MS} ms and was killed`);
  return { exitCode, stdout, stderr: await stderr };
}

test('a rejection no await reaches, before the answer, is the one bug answer with exit 2', async t => {
  const home = await scratch(t);
  const { exitCode, stdout, stderr } = await program(LOST, ['early'], { home });
  assert.equal(exitCode, 2);
  const lines = stdout.trimEnd().split('\n');
  assert.equal(lines.length, 1);
  const answer = answerIn(lines[0] ?? '', z.unknown());
  assert.deepEqual(
    [answer.ok, answer.action, answer.issues.map(i => i.code)],
    [false, 'bug', ['INTERNAL_ERROR']],
  );
  assert.deepEqual([answer.code, answer.result, answer.next], ['REFUSED', null, []]);
  assert.match(stderr, /lost before the answer/);
});

test('stdin whose chunks are no bytes ends the call as an internal error', async t => {
  const home = await scratch(t);
  const stdin = '{"name":"Ada"}';
  const { exitCode, stdout } = await program(DECODED, ['greet', '--input', '-'], { home, stdin });
  const answer = answerIn(stdout, z.unknown());
  assert.deepEqual(
    [exitCode, answer.action, answer.issues.map(issue => [issue.code, issue.message])],
    [2, 'bug', [['INTERNAL_ERROR', 'stdin gave a chunk that is no bytes']]],
  );
});

test('an error no await reaches, after the answer, goes to stderr with exit 2', async t => {
  const home = await scratch(t);
  for (const [command, said] of [
    ['late', /lost after the answer/],
    ['thrown', /SyntaxError/],
  ] as const) {
    const { exitCode, stdout, stderr } = await afterAnswer(command, home);
    assert.deepEqual(
      [exitCode, stdout],
      [
        2,
        '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
          '"result":{"done":true},"issues":[],"next":[]}\n',
      ],
    );
    assert.match(stderr, said);
  }
});

test('the first lost error ends the program, beside an open timer and when it comes again', async t => {
  const home = await scratch(t);
  for (const [command, said] of [
    ['open', 'lost beside an open timer'],
    ['repeated', 'lost again'],
  ] as const) {
    const { exitCode, stdout, stderr } = await program(LOST, [command], { home });
    assert.deepEqual([exitCode, stdout.trimEnd().split('\n').length], [2, 1]);
    assert.equal(stderr.split(`Cause: Error: ${said}`).length - 1, 1);
  }
});

test('while a call runs, every other write to stdout goes to stderr, so stdout holds its JSON answer alone', async t => {
  const home = await scratch(t);
  const { exitCode, stdout, stderr } = await program(CHATTY, ['say'], { home });
  const answer =
    '{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",' +
    '"result":{"said":true},"issues":[],"next":[]}\n';
  assert.deepEqual([exitCode, stdout], [0, `${answer}${answer}`]);
  assert.equal(stderr, 'a line of console.log\na write to stdout\n'.repeat(2));
});

test('run in the process of a test leaves no handler on the process, and stdout as it was', async () => {
  const greet = read({
    description: 'greets',
    output: z.object({ greeting: z.string() }),
    run: () => ({ greeting: 'Hello!' }),
  });
  const hello = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'greets',
    commands: { greet },
  });
  const events = ['uncaughtException', 'unhandledRejection'] as const;
  const before = events.map(event => process.listenerCount(event));
  const write = process.stdout.write;
  const { exitCode } = await run(hello, ['greet']);
  await greet.invoke({});
  assert.deepEqual([exitCode, events.map(event => process.listenerCount(event))], [0, before]);
  assert.equal(process.stdout.write, write);
});
