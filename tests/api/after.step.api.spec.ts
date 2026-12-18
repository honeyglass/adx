// A step of an after for a code that command.step(), schema.step() or step() did not make refuses
// every tool of the process, and nothing empties the afters a process made, so this case stands
// in a process of its own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { after, code, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greetOne = () =>
  read({ description: 'greets one person', output: z.object({}), run: () => ({}) });

test('a step of an after for a code that command.step(), schema.step() or step() did not make refuses every tool of the process at the start, listed or not, before the after the tool does not list', async () => {
  const byHand: unknown = { description: 'greets one person', command: 'hello greet' };
  const twice = code('TWICE', 'fix', 'Name each person once');
  const stray = code('STRAY', 'fix', 'Ask the person');
  const third = code('THIRD', 'fix', 'Ask the person');
  const greet = greetOne();
  const hello = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { greet },
    // @ts-expect-error a tool without types passes a step by hand
    next: [after(twice, () => [byHand])],
  });
  // @ts-expect-error a tool without types passes a step by hand
  after(stray, () => [byHand]);
  // the step to greet makes it an after of hello, which hello does not list
  // @ts-expect-error a tool without types passes a step by hand
  after(third, () => [byHand, greet.step()]);
  const other = tool({
    name: 'other',
    version: '0.1.0',
    description: 'x',
    commands: { greet: greetOne() },
  });
  const answers = [await run(hello, ['greet']), await run(other, ['greet'])].map(ran => {
    const answer = answerIn(ran.stdout, z.unknown());
    return [ran.exitCode, answer.action, answer.issues.map(i => [i.code, i.message])];
  });
  const made = 'was not made by command.step(), schema.step() or step()';
  const unmade = [
    ['DECLARATION', `a step of the after for TWICE ${made}`],
    ['DECLARATION', `a step of the after for STRAY ${made}`],
    ['DECLARATION', `a step of the after for THIRD ${made}`],
  ];
  assert.deepEqual(answers, [
    [
      2,
      'bug',
      [
        ...unmade,
        ['DECLARATION', 'an after for THIRD is made, and hello does not list it in next'],
      ],
    ],
    [2, 'bug', unmade],
  ]);
});
