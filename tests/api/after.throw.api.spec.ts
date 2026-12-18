// An after for a code whose function throws refuses every tool of the process, and nothing
// empties the afters a process made, so this case stands in a process of its own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { after, code, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greetOne = () =>
  read({ description: 'greets one person', output: z.object({}), run: () => ({}) });

test('an after for a code whose function throws makes every call of every tool of the process answer INTERNAL_ERROR, though no tool lists it', async () => {
  const broken = code('BROKEN', 'fix', 'Ask the person');
  after(broken, () => {
    throw new Error('the after broke');
  });
  const hello = tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { greet: greetOne() },
  });
  const other = tool({
    name: 'other',
    version: '0.1.0',
    description: 'x',
    commands: { greet: greetOne() },
  });
  const answers = [await run(hello, ['greet']), await run(other, [])].map(ran => {
    const answer = answerIn(ran.stdout, z.unknown());
    return [ran.exitCode, answer.action, answer.issues.map(i => i.code)];
  });
  const broke = [2, 'bug', ['INTERNAL_ERROR']];
  assert.deepEqual(answers, [broke, broke]);
});
