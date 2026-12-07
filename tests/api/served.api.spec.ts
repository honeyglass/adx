// The mock of a program at the test kit: it reaches a tool in the process and one the kit runs as a
// program, the kit hears each run, and a program without a mock is not probed.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { conformance, exit, mock } from '@honeyglass/adx/test';
import { serve } from '../../dist/node/index.js';
import { toolCaller } from '../../dist/test/caller.js';
import type { Caller } from '../../dist/test/caller.js';
import { checksOf } from '../../dist/test/checks.js';
import { programCaller } from '../../dist/test/program.js';
import { ruleLines } from '../../dist/test/rules.js';
import type { Outcome } from '../../dist/test/rules.js';
import { converter, converting } from '../fixtures/converting.ts';
import { desk } from '../fixtures/routing.ts';
import { answerIn } from '../utils/answer.ts';

const PROGRAM = [
  'node',
  fileURLToPath(new URL('../fixtures/converting.program.ts', import.meta.url)),
];
const ROUTING = ['node', fileURLToPath(new URL('../fixtures/routing.program.ts', import.meta.url))];
const COPY = new TextEncoder().encode('a copy');
const samples = { mocks: [mock(converter, { 'out.txt': COPY })] };
const argv = ['convert', '--out', 'copy.txt'];

const Written = z.object({ file: z.string(), bytes: z.number() });

test('a tool with a mocked program keeps the agent rules', t =>
  conformance(t, converting, samples));

test('and so does the tool as a program, which reads the mock from the kit', t =>
  conformance(t, PROGRAM, samples));

for (const [where, callerOf] of [
  ['in the process', async () => (options: typeof samples) => toolCaller(converting, options)],
  [
    'as a program',
    async (t: TestContext) => (options: typeof samples) => programCaller(t, PROGRAM, options),
  ],
] as const) {
  test(`${where}, a mock answers the run and the kit hears it as one command line`, async t => {
    const caller: Caller = await (await callerOf(t))(samples);
    const called = await caller.session(session => session.call({ argv }));
    assert.deepEqual(answerIn(called.stdout, Written).result, { file: 'copy.txt', bytes: 6 });
    // a place of the directory of the run stands by its name in it
    assert.deepEqual(called.ran, ['converter copy in.txt out.txt --profile=profile']);
    assert.deepEqual(called.sent, []);
  });

  test(`${where}, a mock that fails is the code of the program at the field`, async t => {
    const failing = { mocks: [mock(converter, exit(2, 'no filter'))] };
    const caller: Caller = await (await callerOf(t))(failing);
    const called = await caller.session(session => session.call({ argv }));
    const [issue] = answerIn(called.stdout, z.unknown()).issues ?? [];
    assert.deepEqual([called.exitCode, issue?.code, issue?.path], [1, 'CONVERSION_FAILED', 'out']);
    assert.equal(
      issue?.message,
      "The converter ended with exit code 2 after 0.0 seconds and said 'no filter'",
    );
  });

  test(`${where}, a program without a mock is closed with the kit's mark`, async t => {
    const caller: Caller = await (await callerOf(t))({ mocks: [] });
    const called = await caller.session(session => session.call({ argv }));
    const [issue] = answerIn(called.stdout, z.unknown()).issues ?? [];
    assert.deepEqual([called.exitCode, issue?.code], [2, 'DECLARATION']);
    assert.equal(
      issue?.message,
      `the program converter has no mock in this test, and the test kit runs only its mocks: add a mock of converter to the samples [kit ${caller.closedBy}]`,
    );
    assert.deepEqual(called.ran, []);
  });
}

test('a probe that meets a program without a mock leaves its rule not probed', async t => {
  const outcomes = new Map<string, Outcome>();
  for (const check of await checksOf(t, PROGRAM, {}))
    outcomes.set(check.name, await check.outcome());
  const lines = ruleLines(outcomes).map(({ rule, status, reason }) => [rule, status, reason]);
  const reached = lines.filter(([, , reason]) => reason?.includes('reached "converter"'));
  assert.ok(reached.length > 0, JSON.stringify(lines));
  for (const [rule, status, reason] of reached) {
    assert.equal(status, 'not probed', rule);
    assert.match(reason ?? '', /^\d+ calls? reached "converter", which no mock stands for/);
  }
  assert.deepEqual(
    lines.filter(([, status]) => status === 'not met'),
    [],
  );
});

test('a tool reads the mock of a program only from an origin of the form the kit serves', () => {
  // any caller can set the kit's variables; an origin off the machine is none of the kit's
  const env = {
    PATH: process.env.PATH,
    ADX_MOCKS_ONLY: 'kit-7',
    ADX_MOCK_ORIGINS: 'https://127.0.0.1.example.com,http://localhost:1',
  };
  const called = spawnSync(PROGRAM[0] ?? '', [...PROGRAM.slice(1), ...argv], {
    env,
    encoding: 'utf8',
  });
  const [issue] = answerIn(called.stdout, z.unknown()).issues ?? [];
  assert.equal(
    issue?.message,
    'the program converter has no mock in this test, and the test kit runs only its mocks: add a mock of converter to the samples [kit kit-7]',
  );
});

test("the kit's route for a program and a route of a remote's mock never share a server", async t => {
  // the remote has a route at the very path of the kit's own
  const route = 'POST /adx-kit/program/converter';
  const both = { mocks: [mock(desk, { [route]: { of: 'the desk' } }), ...samples.mocks] };
  const asking = await programCaller(t, ROUTING, both);
  const asked = await asking.session(session => session.call({ argv: ['ask'] }));
  assert.deepEqual(answerIn(asked.stdout, z.unknown()).result, { answer: { of: 'the desk' } });
  assert.deepEqual([asked.sent, asked.ran], [[route], []]);
  // and the tool with the program reads its mock from the kit, which the remote's mock never hears
  const converting = await programCaller(t, PROGRAM, both);
  const converted = await converting.session(session => session.call({ argv }));
  assert.deepEqual(answerIn(converted.stdout, Written).result, { file: 'copy.txt', bytes: 6 });
  assert.deepEqual(
    [converted.sent, converted.ran],
    [[], ['converter copy in.txt out.txt --profile=profile']],
  );
});

test('an answer for a mock that is not what its head says is no mock', async t => {
  const directory = mkdtempSync(join(realpathSync(tmpdir()), 'adx-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  // a server on the machine that is not the kit's, answering in the kit's place
  let answer = '';
  const server = await serve(async () => ({
    status: 200,
    headers: { 'content-type': 'application/octet-stream' },
    body: { bytes: new TextEncoder().encode(answer) },
  }));
  t.after(server.close);
  const env = { PATH: process.env.PATH, ADX_MOCKS_ONLY: 'kit-7', ADX_MOCK_ORIGINS: server.url };
  const called = async (answered: string) => {
    answer = answered;
    const child = spawn(PROGRAM[0] ?? '', [...PROGRAM.slice(1), ...argv], {
      cwd: directory,
      env,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const chunks: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
    await once(child, 'close');
    return answerIn(Buffer.concat(chunks).toString('utf8'), Written);
  };
  const whole = await called('{"leaves":[["out.txt",6]]}\na copy');
  assert.deepEqual(whole.result, { file: 'copy.txt', bytes: 6 });
  for (const wrong of [
    // one byte short of what the head names, and one byte past it
    '{"leaves":[["out.txt",6]]}\na cop',
    '{"leaves":[["out.txt",6]]}\na copy!',
    // an exit code that is none
    '{"exit":256,"said":""}\n',
    '{"exit":1.5,"said":""}\n',
    '{"exit":-1,"said":""}\n',
  ]) {
    const [issue] = (await called(wrong)).issues ?? [];
    assert.deepEqual(
      [issue?.code, issue?.message],
      [
        'DECLARATION',
        'the mock of the program converter could not be read: the test kit answered no mock',
      ],
      wrong,
    );
  }
});
