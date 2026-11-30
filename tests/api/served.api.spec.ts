// Decision 106 at the test kit: the fake of a program reaches a tool in the process and one the
// kit runs as a program, the kit hears each run, and a program without a fake is not probed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { conformance, exit, fake } from '@honeyglass/adx/test';
import { toolCaller } from '../../dist/test/caller.js';
import type { Caller } from '../../dist/test/caller.js';
import { checksOf } from '../../dist/test/checks.js';
import { programCaller } from '../../dist/test/program.js';
import { ruleLines } from '../../dist/test/rules.js';
import type { Outcome } from '../../dist/test/rules.js';
import { converter, converting } from '../fixtures/converting.ts';
import { answerIn } from '../utils/answer.ts';

const PROGRAM = [
  'node',
  fileURLToPath(new URL('../fixtures/converting.program.ts', import.meta.url)),
];
const COPY = new TextEncoder().encode('a copy');
const samples = { fakes: [fake(converter, { 'out.txt': COPY })] };
const argv = ['convert', '--out', 'copy.txt'];

const Written = z.object({ file: z.string(), bytes: z.number() });

test('a tool with a faked program keeps the agent rules', t => conformance(t, converting, samples));

test('and so does the tool as a program, which reads the fake from the kit', t =>
  conformance(t, PROGRAM, samples));

for (const [where, callerOf] of [
  ['in the process', async () => (options: typeof samples) => toolCaller(converting, options)],
  [
    'as a program',
    async (t: TestContext) => (options: typeof samples) => programCaller(t, PROGRAM, options),
  ],
] as const) {
  test(`${where}, a fake answers the run and the kit hears it as one command line`, async t => {
    const caller: Caller = await (await callerOf(t))(samples);
    const called = await caller.session(session => session.call({ argv }));
    assert.deepEqual(answerIn(called.out, Written).result, { file: 'copy.txt', bytes: 6 });
    // a place of the folder of the run stands by its name in it
    assert.deepEqual(called.ran, ['converter copy in.txt out.txt --profile=profile']);
    assert.deepEqual(called.sent, []);
  });

  test(`${where}, a fake that fails is the code of the program at the field`, async t => {
    const failing = { fakes: [fake(converter, exit(2, 'no filter'))] };
    const caller: Caller = await (await callerOf(t))(failing);
    const called = await caller.session(session => session.call({ argv }));
    const [issue] = answerIn(called.out, z.unknown()).issues ?? [];
    assert.deepEqual([called.exit, issue?.code, issue?.path], [1, 'CONVERSION_FAILED', 'out']);
    assert.equal(
      issue?.message,
      "The converter ended with exit code 2 after 0.0 seconds and said 'no filter'",
    );
  });

  test(`${where}, a program without a fake is closed with the kit's mark`, async t => {
    const caller: Caller = await (await callerOf(t))({ fakes: [] });
    const called = await caller.session(session => session.call({ argv }));
    const [issue] = answerIn(called.out, z.unknown()).issues ?? [];
    assert.deepEqual([called.exit, issue?.code], [2, 'DECLARATION']);
    assert.equal(
      issue?.message,
      `the program converter has no fake in this test, and the test kit runs only its fakes: add a fake of converter to the samples [kit ${caller.closedBy}]`,
    );
    assert.deepEqual(called.ran, []);
  });
}

test('a probe that meets a program without a fake leaves its rule not probed', async t => {
  const outcomes = new Map<string, Outcome>();
  for (const check of await checksOf(t, PROGRAM, {}))
    outcomes.set(check.name, await check.outcome());
  const lines = ruleLines(outcomes).map(({ rule, status, reason }) => [rule, status, reason]);
  const reached = lines.filter(([, , reason]) => reason?.includes('reached "converter"'));
  assert.ok(reached.length > 0, JSON.stringify(lines));
  for (const [rule, status, reason] of reached) {
    assert.equal(status, 'not probed', rule);
    assert.match(reason ?? '', /^\d+ calls? reached "converter", which no fake stands for/);
  }
  assert.deepEqual(
    lines.filter(([, status]) => status === 'failed'),
    [],
  );
});

test('a tool reads the fake of a program only from an origin of the form the kit serves', () => {
  // any caller can set the kit's variables; an origin off the machine is none of the kit's
  const env = {
    PATH: process.env.PATH,
    ADX_FAKES_ONLY: 'kit-7',
    ADX_FAKE_ORIGINS: 'https://127.0.0.1.example.com,http://localhost:1',
  };
  const called = spawnSync(PROGRAM[0] ?? '', [...PROGRAM.slice(1), ...argv], {
    env,
    encoding: 'utf8',
  });
  const [issue] = answerIn(called.stdout, z.unknown()).issues ?? [];
  assert.equal(
    issue?.message,
    'the program converter has no fake in this test, and the test kit runs only its fakes: add a fake of converter to the samples [kit kit-7]',
  );
});
