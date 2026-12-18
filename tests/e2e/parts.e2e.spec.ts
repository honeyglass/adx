// proto/examples/parts.ts as a program, with the answers of the guide's "Input that has parts".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const PARTS = join(PROTO, 'examples', 'parts.ts');

const hello = (home: string, ...argv: string[]) => program(PARTS, argv, { home });

test('points at the second place a name stands', async t => {
  const home = await scratch(t);
  const people = '{"people":[{"name":"Ada"},{"name":"Bob"},{"name":"Ada"}]}';
  const { exitCode, stdout } = await hello(home, 'greet-all', '--input', people);
  const issue = answerIn(stdout, z.unknown()).issues?.[0];
  assert.equal(exitCode, 1);
  assert.deepEqual([issue?.code, issue?.path], ['NAME_TWICE', 'people.2.name']);
});

test('lists its schemas, shows one, and refuses a part that fails it', async t => {
  const home = await scratch(t);
  const Schemas = z.object({ schemas: z.array(z.strictObject({ name: z.string() })) });
  assert.deepEqual(answerIn((await hello(home, 'schema')).stdout, Schemas).result?.schemas, [
    { name: 'person' },
  ]);
  const Schema = z.object({ schema: z.object({ required: z.array(z.string()) }) });
  const person = answerIn((await hello(home, 'schema', 'person')).stdout, Schema);
  assert.deepEqual(person.result?.schema.required, ['name']);
  const people = '{"people":[{"name":"Ada","lang":"xx"}]}';
  const refused = await hello(home, 'greet-all', '--input', people);
  const issue = answerIn(refused.stdout, z.unknown()).issues?.[0];
  assert.equal(refused.exitCode, 1);
  assert.deepEqual(
    [issue?.code, issue?.path, issue?.next[0]?.command],
    ['INVALID_INPUT', 'people.0.lang', 'hello schema person'],
  );
});
