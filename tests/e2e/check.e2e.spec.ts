// proto/examples/check.ts as a program, with the answers of the guide's "Input that has parts" and
// "Refusing bad input with a hint".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const CHECK = join(PROTO, 'examples', 'check.ts');

const hello = (home: string, ...argv: string[]) => program(CHECK, argv, { home });

test('names the schema to write, and refuses a part that fails it', async t => {
  const home = await scratch(t);
  const added = await hello(home, 'friends', 'add', '--name', 'ada', '--kind', 'colleague');
  assert.deepEqual(
    answerIn(added.stdout, z.unknown()).next?.map(step => step.command),
    ['hello schema colleague', 'hello friends describe --name ada'],
  );
  const about = '{"about":{"team":7}}';
  const refused = await hello(home, 'friends', 'describe', '--name', 'ada', '--input', about);
  const issue = answerIn(refused.stdout, z.unknown()).issues?.[0];
  assert.equal(refused.exitCode, 1);
  assert.deepEqual(
    [issue?.code, issue?.path, issue?.next[0]?.command],
    ['INVALID_INPUT', 'about.team', 'hello schema colleague'],
  );
});

test('checks a card against the schema of its kind, and names the listed card', async t => {
  const home = await scratch(t);
  await hello(home, 'friends', 'add', '--name', 'ada', '--kind', 'colleague');
  const card = JSON.stringify({ card: { text: 'x'.repeat(90) } });
  const refused = await hello(home, 'friends', 'card', '--name', 'ada', '--input', card);
  const issue = answerIn(refused.stdout, z.unknown()).issues?.[0];
  assert.equal(refused.exitCode, 1);
  assert.deepEqual(
    [issue?.code, issue?.path, issue?.next[0]?.command],
    ['INVALID_INPUT', 'card.text', 'hello schema card'],
  );
});

test('a hint carries the kind of the refused call and lists the friends of that kind', async t => {
  const home = await scratch(t);
  await hello(home, 'friends', 'add', '--name', 'bob', '--kind', 'relative');
  const refused = await hello(home, 'friends', 'greet', '--kind', 'colleague', '--name', 'bob');
  const issue = answerIn(refused.stdout, z.unknown()).issues?.[0];
  assert.equal(refused.exitCode, 1);
  assert.deepEqual(
    [issue?.code, issue?.path, issue?.next[0]?.command],
    ['WRONG_KIND', 'name', 'hello friends show --kind colleague --name'],
  );
});
