// proto/examples/next.ts as a program, with the answers of the guide's "Next steps".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const NEXT = join(PROTO, 'examples', 'next.ts');

const hello = (home: string, ...argv: string[]) => program(NEXT, argv, { home });

const firstStep = async (home: string, ...argv: string[]) =>
  answerIn((await hello(home, ...argv)).stdout, z.unknown()).next?.[0];

test('the start leads to a first friend, and a new friend to a greeting', async t => {
  const home = await scratch(t);
  assert.deepEqual(await firstStep(home), {
    description: 'remembers a friend',
    command: 'hello friends add',
    requires: ['name', 'lang'],
  });
  assert.deepEqual(await firstStep(home, 'friends', 'add', '--name', 'bob', '--lang', 'de'), {
    description: 'greets one person',
    command: 'hello greet --lang de',
    requires: ['name'],
  });
  assert.deepEqual(await firstStep(home), {
    description: 'greets one person',
    command: 'hello greet',
    requires: ['name'],
  });
});

test('a refusal names the command that helps, and that command runs', async t => {
  const home = await scratch(t);
  const argv = ['greet', '--name', 'Ada', '--lang', 'eo', '--style', 'formal'];
  const { exitCode, stdout } = await hello(home, ...argv);
  const issue = answerIn(stdout, z.unknown()).issues?.[0];
  assert.deepEqual(
    [exitCode, issue?.code, issue?.path, issue?.command],
    [1, 'NO_FORMAL_GREETING', 'style', 'hello language --lang eo'],
  );
  const shown = answerIn((await hello(home, 'language', '--lang', 'eo')).stdout, z.unknown());
  assert.deepEqual(shown.result, { code: 'eo', name: 'Esperanto', hello: 'Saluton' });
});
