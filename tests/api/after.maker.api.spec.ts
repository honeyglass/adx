// A step of an after for a code that no maker made refuses every tool of the process, and nothing
// empties the afters a process made, so this case stands in a process of its own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { after, code, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greetOne = () =>
  read({ description: 'greets one person', output: z.object({}), run: () => ({}) });

test('a step of an after for a code that no maker made refuses every tool of the process at the start, listed or not', async () => {
  const byHand: unknown = { description: 'greets one person', command: 'hello greet' };
  const twice = code('TWICE', 'fix', 'Name each person once');
  const stray = code('STRAY', 'fix', 'Ask the person');
  const hello = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { greet: greetOne() },
    // @ts-expect-error a tool without types passes a step by hand
    next: [after(twice, () => [byHand])],
  });
  // @ts-expect-error a tool without types passes a step by hand
  after(stray, () => [byHand]);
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
  const refused = [
    2,
    'bug',
    [
      ['DECLARATION', `a step of the after for TWICE ${made}`],
      ['DECLARATION', `a step of the after for STRAY ${made}`],
    ],
  ];
  assert.deepEqual(answers, [refused, refused]);
});
