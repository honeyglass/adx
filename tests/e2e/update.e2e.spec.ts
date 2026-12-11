// proto/examples/update.ts as a program, with the answers of "The data directory".
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';
import type { Call } from '../utils/program.ts';

const UPDATE = join(PROTO, 'examples', 'update.ts');

const hello = (call: Call, ...argv: string[]) => program(UPDATE, argv, call);

const codeOf = (stdout: string) => answerIn(stdout, z.unknown()).issues?.[0]?.code;

test('edit changes the language of a stored friend, and its dry run shows the change', async t => {
  const call = { home: await scratch(t) };
  const added = await hello(call, 'friends', 'add', '--name', 'ada', '--lang', 'de');
  assert.equal(added.exitCode, 0);
  const edit = ['friends', 'edit', '--name', 'ada', '--lang', 'en'];
  const Changed = z.object({ changes: z.object({ changed: z.array(z.string()) }) });
  const dry = answerIn((await hello(call, ...edit, '--dry-run')).stdout, Changed);
  assert.deepEqual([dry.applied, dry.result?.changes.changed], [false, ['lang']]);
  assert.equal((await hello(call, ...edit)).exitCode, 0);
  const file = join(call.home, '.hello', 'friends', 'ada.json');
  assert.equal(await readFile(file, 'utf8'), '{"name":"ada","lang":"en"}');
});

test('a group refuses --home, and a directory that is not there is ROOT_NOT_FOUND', async t => {
  const home = await scratch(t);
  const group = await hello({ home }, 'friends', '--home', home);
  const issue = answerIn(group.stdout, z.unknown()).issues?.[0];
  assert.deepEqual([issue?.code, issue?.command], ['UNKNOWN_OPTION', 'hello friends']);
  const empty = await hello({ home, env: { HELLO_HOME: '' } }, 'friends', 'add', '--name');
  assert.equal(codeOf(empty.stdout), 'ROOT_NOT_FOUND');
  const nope = join(home, 'nope');
  const missing = await hello({ home }, 'friends', 'add', '--name', '--home', nope);
  assert.equal(codeOf(missing.stdout), 'ROOT_NOT_FOUND');
});
