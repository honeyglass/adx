// proto/examples/paths.ts as a program, with the answers of "Files the call names".
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const PATHS = join(PROTO, 'examples', 'paths.ts');
const ADD = ['add', '--file', 'ideas/q3.md', '--title', 'Q3 roadmap', '--text=- ship saved carts'];

const notes = (home: string, ...argv: string[]) => program(PATHS, argv, { home });

const noteIn = (home: string) => readFile(join(home, 'notes', 'ideas', 'q3.md'), 'utf8');

test('add stores the note the call names, and append adds to its end after a dry run', async t => {
  const home = await scratch(t);
  assert.equal((await notes(home, ...ADD)).exitCode, 0);
  assert.equal(await noteIn(home), '# Q3 roadmap\n\n- ship saved carts\n');
  const append = ['append', '--file', 'ideas/q3.md', '--text=- ship gift cards'];
  const Added = z.object({ changes: z.object({ added: z.array(z.string()) }) });
  const dry = answerIn((await notes(home, ...append, '--dry-run')).stdout, Added);
  assert.deepEqual([dry.applied, dry.result?.changes.added], [false, ['- ship gift cards']]);
  assert.equal((await notes(home, ...append)).exitCode, 0);
  assert.equal(await noteIn(home), '# Q3 roadmap\n\n- ship saved carts\n- ship gift cards\n');
});

test('a taken note and a path that leaves the directory are refused at file', async t => {
  const home = await scratch(t);
  assert.equal((await notes(home, ...ADD)).exitCode, 0);
  const other = ['add', '--file', 'ideas/q3.md', '--title', 'Q3', '--text=- tbd'];
  const taken = answerIn((await notes(home, ...other)).stdout, z.unknown()).issues?.[0];
  assert.deepEqual(
    [taken?.code, taken?.path, taken?.message],
    ['ALREADY_EXISTS', 'file', 'The note ideas/q3.md exists and holds other bytes'],
  );
  const outside = ['add', '--file', '../.ssh/config', '--title', 'x', '--text=x'];
  const issue = answerIn((await notes(home, ...outside)).stdout, z.unknown()).issues?.[0];
  assert.deepEqual([issue?.code, issue?.path], ['PATH_OUTSIDE', 'file']);
});
