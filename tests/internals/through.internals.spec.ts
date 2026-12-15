// A call in the process, which no public API reaches outside the kit's scratch directory, so the
// call is made here from adx's code, around a scratch home of its own.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { effect, envDir, read, root, tool } from '../../index.ts';
import { runnerOf } from '#command';
import type { Surroundings } from '#core';
import { specOf } from '#tool';
import { scratch } from '../../node/scratch.ts';
import { called } from '../../tool/through.ts';

const home = root('home', envDir('NOTES_HOME'), { description: 'holds the notes' });
const noteFile = (name: string) => home.file(`notes/${name}.md`, { at: 'name', label: 'note' });
const add = effect({
  description: 'adds a note',
  input: z.object({ name: z.string() }),
  example: { name: 'a' },
  plan: ({ name }, { files }) => files.write(noteFile(name), 'x'),
});
const count = read({
  description: 'counts the notes',
  run: async () => ({
    notes: (await home.list('notes', '.md', { at: home, label: 'note' })).length,
  }),
});
const thrown = { error: new TypeError('boom'), text: 'text' };
const broken = read({
  description: 'throws',
  input: z.object({ what: z.enum(['error', 'text']) }),
  example: { what: 'error' },
  run: ({ what }) => {
    throw thrown[what];
  },
});
const notes = tool({
  name: 'notes',
  version: '0.1.0',
  description: 'keeps notes',
  roots: [home],
  commands: { add, count, broken },
});
const RUN = {
  dryRun: false,
  fields: undefined,
  lists: undefined,
  page: undefined,
  replace: false,
  directories: {},
};

function inProcess(command: object, input: unknown, around: Surroundings) {
  const spec = specOf(notes);
  const runner = runnerOf(command);
  assert.ok(spec !== undefined && runner !== undefined);
  return called(spec, { runner, input, run: RUN }, around);
}

test('a call in the process writes and reads the data of the home and the variables it was handed', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const moved = join(made.directory, 'moved');
  mkdirSync(moved);
  const added = await inProcess(add, { name: 'a' }, { ...made, env: {} });
  assert.deepEqual([added.answer.ok, added.answer.applied], [true, true]);
  assert.equal(existsSync(join(made.home, '.notes/notes/a.md')), true);
  const counted = await inProcess(count, {}, { ...made, env: {} });
  assert.deepEqual(counted.answer.result, { notes: 1 });
  const elsewhere = await inProcess(count, {}, { ...made, env: { NOTES_HOME: moved } });
  assert.deepEqual(elsewhere.answer.result, { notes: 0 });
});

test('a refused input is the answer, with the command that shows what the command takes', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  for (const input of [{}, 'a', null]) {
    const { answer } = await inProcess(add, input, { ...made, env: {} });
    assert.deepEqual(
      [answer.ok, answer.action, answer.state],
      [false, 'fix', 'Nothing was changed.'],
    );
    const issues = answer.issues ?? [];
    assert.ok(issues.length > 0);
    for (const issue of issues) {
      assert.deepEqual([issue.code, issue.command], ['INVALID_INPUT', 'notes schema add']);
    }
  }
});

test('an error of a handler is answered as a bug, and the call never rejects', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  for (const what of ['error', 'text']) {
    const { answer, err } = await inProcess(broken, { what }, { ...made, env: {} });
    const codes = (answer.issues ?? []).map(issue => issue.code);
    assert.deepEqual([answer.ok, answer.action, codes], [false, 'bug', ['INTERNAL_ERROR']]);
    if (what === 'error') assert.match(err ?? '', /boom/);
  }
});

test('a broken setup refuses the call before its handler runs', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  let runs = 0;
  const hidden = read({
    description: 'counts its calls',
    run: async () => {
      runs += 1;
      return {};
    },
  });
  const named = tool({
    name: 'named',
    version: '0',
    description: 'x',
    commands: { schema: hidden },
  });
  const spec = specOf(named);
  const runner = runnerOf(hidden);
  assert.ok(spec !== undefined && runner !== undefined);
  const { answer } = await called(spec, { runner, input: {}, run: RUN }, { ...made, env: {} });
  const issues = answer.issues ?? [];
  assert.deepEqual([answer.ok, answer.action], [false, 'bug']);
  assert.ok(issues.length > 0);
  assert.ok(issues.every(issue => issue.code === 'DECLARATION'));
  assert.equal(runs, 0);
});

test('two calls at once each read the surroundings they were handed', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const one = join(made.directory, 'one');
  const two = join(made.directory, 'two');
  mkdirSync(join(one, 'notes'), { recursive: true });
  mkdirSync(join(two, 'notes'), { recursive: true });
  writeFileSync(join(one, 'notes/a.md'), 'x');
  writeFileSync(join(two, 'notes/a.md'), 'x');
  writeFileSync(join(two, 'notes/b.md'), 'x');
  const answered = await Promise.all([
    inProcess(count, {}, { ...made, env: { NOTES_HOME: one } }),
    inProcess(count, {}, { ...made, env: { NOTES_HOME: two } }),
  ]);
  assert.deepEqual(
    answered.map(({ answer }) => answer.result),
    [{ notes: 1 }, { notes: 2 }],
  );
});
