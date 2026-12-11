// proto/notes.ts as a program: add-indexed, the command of the guide's "Files the call names"
// that writes a note and the index of the notes in one commit.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const NOTES = join(PROTO, 'notes.ts');

const notes = (home: string, ...argv: string[]) => program(NOTES, argv, { home });

const added = (file: string, title: string) =>
  ['add-indexed', '--file', file, '--title', title, '--text=- tbd'] as const;

const indexIn = (home: string) => readFile(join(home, 'notes', 'index.md'), 'utf8');

/** A scratch home whose notes directory holds an index the person wrote. */
async function withIndex(home: string, index: string) {
  await mkdir(join(home, 'notes'));
  await writeFile(join(home, 'notes', 'index.md'), index);
}

test('the first note creates the index, and each later note adds its line', async t => {
  const home = await scratch(t);
  const first = await notes(home, ...added('ideas/q3.md', 'Q3 roadmap'), '--output', 'text');
  assert.deepEqual([first.exitCode, first.stdout], [0, 'ideas/q3.md (20 bytes)\napplied  true\n']);
  assert.equal((await notes(home, ...added('ideas/q4.md', 'Q4'))).exitCode, 0);
  assert.equal(await indexIn(home), '- [Q3 roadmap](ideas/q3.md)\n- [Q4](ideas/q4.md)\n');
});

test('a note written again changes its line in place, every other line stays, and a dry run writes nothing', async t => {
  const home = await scratch(t);
  await withIndex(home, '# Notes\n\n- [Q4](ideas/q4.md)\n');
  assert.equal((await notes(home, ...added('ideas/q3.md', 'Q3 roadmap'))).exitCode, 0);
  const again = await notes(home, ...added('ideas/q4.md', 'Q4 plan'), '--replace');
  assert.equal(again.exitCode, 0);
  const index = '# Notes\n\n- [Q4 plan](ideas/q4.md)\n- [Q3 roadmap](ideas/q3.md)\n';
  assert.equal(await indexIn(home), index);
  const dry = await notes(home, ...added('ideas/q5.md', 'Q5'), '--dry-run');
  assert.deepEqual([dry.exitCode, answerIn(dry.stdout, z.unknown()).applied], [0, false]);
  assert.equal(existsSync(join(home, 'notes', 'ideas', 'q5.md')), false);
  assert.equal(await indexIn(home), index);
});

test('an index of CRLF lines keeps them, and gets no second line for a note written again', async t => {
  const home = await scratch(t);
  await withIndex(home, '# Notes\r\n\r\n- [Q4](ideas/q4.md)\r\n');
  const again = await notes(home, ...added('ideas/q4.md', 'Q4 plan'), '--replace');
  assert.equal(again.exitCode, 0);
  assert.equal(await indexIn(home), '# Notes\r\n\r\n- [Q4 plan](ideas/q4.md)\r\n');
  assert.equal((await notes(home, ...added('ideas/q3.md', 'Q3'))).exitCode, 0);
  assert.equal(
    await indexIn(home),
    '# Notes\r\n\r\n- [Q4 plan](ideas/q4.md)\r\n- [Q3](ideas/q3.md)\r\n',
  );
});

test('a taken note without --replace is refused, and neither the note nor the index changes', async t => {
  const home = await scratch(t);
  assert.equal((await notes(home, ...added('ideas/q3.md', 'Q3 roadmap'))).exitCode, 0);
  const taken = await notes(home, ...added('ideas/q3.md', 'Q3 plan'));
  const answer = answerIn(taken.stdout, z.unknown());
  assert.deepEqual(
    [taken.exitCode, answer.issues?.map(i => [i.code, i.path])],
    [1, [['ALREADY_EXISTS', 'file']]],
  );
  assert.equal(await indexIn(home), '- [Q3 roadmap](ideas/q3.md)\n');
  const note = await readFile(join(home, 'notes', 'ideas', 'q3.md'), 'utf8');
  assert.equal(note, '# Q3 roadmap\n\n- tbd\n');
});
