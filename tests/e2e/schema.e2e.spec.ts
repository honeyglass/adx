// proto/examples/schema.ts as a program, with the answers of the guide's "The tool explains itself".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const SCHEMA = join(PROTO, 'examples', 'schema.ts');

const hello = (home: string, ...argv: string[]) => program(SCHEMA, argv, { home });

test('the start names the skill, and schema says what each action asks and every code', async t => {
  const home = await scratch(t);
  const Start = z.object({ name: z.string(), skill: z.string().nullable() });
  const started = answerIn((await hello(home)).stdout, Start).result;
  assert.deepEqual([started?.name, started?.skill], ['hello', 'hello']);
  const Schema = z.object({
    actions: z.object({ ask: z.unknown() }),
    codes: z.array(z.unknown()),
  });
  const schema = answerIn((await hello(home, 'schema')).stdout, Schema).result;
  assert.deepEqual(schema?.actions.ask, {
    exitCode: 1,
    description: 'only the person can solve it: stop and ask',
  });
  assert.deepEqual(schema?.codes[0], {
    code: 'UNKNOWN_COMMAND',
    action: 'fix',
    hint: 'Use a command the tool lists',
  });
});
