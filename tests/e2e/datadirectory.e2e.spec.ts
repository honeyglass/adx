// proto/examples/datadirectory.ts as a program, with the answers of the guide's "The data directory".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const DATADIRECTORY = join(PROTO, 'examples', 'datadirectory.ts');
const Written = z.object({ file: z.string(), replaces: z.boolean() });

const hello = (home: string, ...argv: string[]) => program(DATADIRECTORY, argv, { home });

test('a dry run of an edit shows what changes', async t => {
  const home = await scratch(t);
  await hello(home, 'friends', 'add', '--name', 'ada', '--lang', 'de');
  const edit = ['friends', 'edit', '--name', 'ada', '--lang', 'en', '--dry-run'];
  const { stdout } = await hello(home, ...edit);
  const Changed = z.object({ changes: z.object({ changed: z.array(z.string()) }) });
  assert.deepEqual(answerIn(stdout, Changed).result?.changes.changed, ['lang']);
});

test('an export builds its file again without --replace', async t => {
  const home = await scratch(t);
  const exported = ['friends', 'export', '--file', 'public/friends.txt'];
  await hello(home, 'friends', 'add', '--name', 'ada', '--lang', 'de');
  const first = answerIn((await hello(home, ...exported)).stdout, Written).result;
  assert.deepEqual([first?.file, first?.replaces], ['public/friends.txt', false]);
  await hello(home, 'friends', 'add', '--name', 'bob', '--lang', 'en');
  const second = await hello(home, ...exported);
  const again = answerIn(second.stdout, Written).result;
  assert.equal(second.exitCode, 0);
  assert.deepEqual([again?.file, again?.replaces], ['public/friends.txt', true]);
  const schema = await hello(home, 'schema', 'friends', 'export');
  assert.equal(
    answerIn(schema.stdout, z.object({ replace: z.string() })).result?.replace,
    'always',
  );
});

test('a data directory that is empty or missing is refused', async t => {
  const home = await scratch(t);
  const env = { HELLO_HOME: '' };
  const empty = await program(DATADIRECTORY, ['friends', 'add', '--name'], { home, env });
  assert.equal(empty.exitCode, 1);
  assert.equal(answerIn(empty.stdout, z.unknown()).issues?.[0]?.code, 'ROOT_NOT_FOUND');
  const missing = await hello(home, 'friends', 'add', '--name', '--home', join(home, 'nope'));
  assert.equal(missing.exitCode, 1);
  assert.equal(answerIn(missing.stdout, z.unknown()).issues?.[0]?.code, 'ROOT_NOT_FOUND');
});
