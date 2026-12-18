// An after for a code whose function answers no list refuses every tool of the process, and
// nothing empties the afters a process made, so this case stands in a process of its own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { after, code, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greetOne = () =>
  read({ description: 'greets one person', output: z.object({}), run: () => ({}) });

test('an after for a code whose function answers no list of steps refuses every tool of the process at the start, listed or not', async () => {
  const listed = greetOne();
  const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');
  const stray = code('STRAY', 'fix', 'Ask the person');
  const hello = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { greet: listed },
    // @ts-expect-error a tool without types answers one step, not a list
    next: [after(noFriends, () => listed.step())],
  });
  // @ts-expect-error a tool without types answers one step, not a list
  after(stray, () => listed.step());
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
  const refused = [
    2,
    'bug',
    [
      ['DECLARATION', 'the after for NO_FRIENDS answers no list of steps'],
      ['DECLARATION', 'the after for STRAY answers no list of steps'],
    ],
  ];
  assert.deepEqual(answers, [refused, refused]);
});
