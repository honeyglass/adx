// proto/examples/values.ts as a program, with the answers of "Options and their values".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const VALUES = join(PROTO, 'examples', 'values.ts');

const hello = (home: string, ...argv: string[]) => program(VALUES, argv, { home });

test('the option alone lists the values of its source, and a value of the list greets', async t => {
  const home = await scratch(t);
  const Listed = z.object({
    option: z.string(),
    values: z.array(z.object({ value: z.string(), description: z.string() })),
  });
  const listed = answerIn((await hello(home, 'greet', '--lang')).stdout, Listed);
  assert.deepEqual(listed.result, {
    option: 'lang',
    values: [
      { value: 'ar', description: 'Arabic' },
      { value: 'de', description: 'German' },
      { value: 'en', description: 'English' },
      { value: 'eo', description: 'Esperanto' },
    ],
  });
  const { exitCode, stdout } = await hello(home, 'greet', '--name', 'Ada', '--lang', 'de');
  assert.deepEqual([exitCode, stdout], [0, '{"ok":true,"result":{"greeting":"Hallo, Ada!"}}\n']);
});

test('a value outside the list is refused, with the call that lists the values', async t => {
  const home = await scratch(t);
  const { exitCode, stdout } = await hello(home, 'greet', '--name', 'Ada', '--lang', 'xx');
  const issue = answerIn(stdout, z.unknown()).issues?.[0];
  assert.deepEqual(
    [exitCode, issue?.code, issue?.path, issue?.command],
    [1, 'NOT_IN_LIST', 'lang', 'hello greet --name Ada --lang'],
  );
});
