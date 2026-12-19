// A call in the process, which no public API reaches outside the kit's scratch directory, so the
// call is made here from adx's code, around a scratch home of its own.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { effect, envDir, list, read, root, tool, Written } from '../../index.ts';
import { lineStep, runnerOf } from '#command';
import { personStep } from '#core';
import type { Surroundings } from '#core';
import { specOf } from '#tool';
import { scratch } from '../../node/scratch.ts';
import { called } from '../../tool/through.ts';

const home = root('home', envDir('NOTES_HOME'), { description: 'holds the notes' });
// no call moves it, so its name is no field of adx
const assets = root('assets', import.meta.dirname, {
  description: 'holds the templates',
  readOnly: true,
});
const noteFile = (name: string) => home.file(`notes/${name}.md`, { at: 'name', label: 'note' });
const add = effect({
  description: 'adds a note',
  input: z.object({ name: z.string(), text: z.string().default('x') }),
  example: { name: 'a' },
  plan: {
    output: Written,
    run: ({ name, text }, { files }) => files.write(noteFile(name), text),
  },
});
const fixed = effect({
  description: 'adds the note of the day',
  replace: false,
  plan: {
    output: Written,
    run: (_, { files }) => files.write(noteFile('today'), 'x'),
  },
});
const pages = list({
  description: 'lists the pages',
  item: z.object({ name: z.string(), size: z.number() }),
  key: 'name',
  fields: ['size'],
  run: (_, { page }) => ({ items: [{ name: `at ${page.cursor}`, size: 1 }] }),
});
const turn = read({
  description: 'moves a cursor',
  input: z.object({ cursor: z.number() }),
  example: { cursor: 2 },
  output: z.object({ turned: z.number() }),
  run: ({ cursor }) => ({ turned: cursor }),
});
const count = read({
  description: 'counts the notes',
  output: z.object({ notes: z.number() }),
  run: async () => ({
    notes: (await home.list('notes', '.md', { at: home, label: 'note' })).length,
  }),
});
const thrown = { error: new TypeError('boom'), text: 'text' };
const broken = read({
  description: 'throws',
  input: z.object({ what: z.enum(['error', 'text']) }),
  example: { what: 'error' },
  output: z.object({}),
  run: ({ what }) => {
    throw thrown[what];
  },
});
const noted = effect({
  description: 'adds a note and names the count',
  input: z.object({ name: z.string() }),
  example: { name: 'a' },
  plan: {
    output: Written,
    run: ({ name }, { files }) => files.write(noteFile(name), 'x'),
  },
  next: () => [count.step()],
});
const notes = tool({
  name: 'notes',
  version: '0.1.0',
  description: 'keeps notes',
  roots: [home, assets],
  commands: { add, count, broken, fixed, noted, pages, turn },
});

function inProcess(
  command: object,
  input: Readonly<Record<string, unknown>>,
  around: Surroundings,
) {
  const spec = specOf(notes);
  const runner = runnerOf(command);
  assert.ok(spec !== undefined && runner !== undefined);
  return called(spec, { runner, input }, around, step => lineStep(step, 'notes'));
}

test('a call in the process writes and reads the data of the home and the variables it was handed', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const moved = join(made.directory, 'moved');
  mkdirSync(moved);
  const added = await inProcess(add, { name: 'a' }, { ...made, env: {} });
  assert.deepEqual([added.answer.ok, added.answer.code], [true, 'APPLIED']);
  assert.equal(existsSync(join(made.home, '.notes/notes/a.md')), true);
  const counted = await inProcess(count, {}, { ...made, env: {} });
  assert.deepEqual(counted.answer.result, { notes: 1 });
  const elsewhere = await inProcess(count, {}, { ...made, env: { NOTES_HOME: moved } });
  assert.deepEqual(elsewhere.answer.result, { notes: 0 });
});

test('a refused input is the answer, with the command that shows what the command takes', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  for (const input of [{}]) {
    const { answer } = await inProcess(add, input, { ...made, env: {} });
    assert.deepEqual(
      [answer.ok, answer.action, answer.state],
      [false, 'fix', 'Nothing was changed.'],
    );
    const issues = answer.issues;
    assert.ok(issues.length > 0);
    for (const issue of issues) {
      assert.deepEqual([issue.code, issue.next[0]?.command], ['INVALID_INPUT', 'notes schema add']);
    }
  }
});

test('an error of a handler is answered as a bug, and the call never rejects', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  for (const what of ['error', 'text']) {
    const { answer, err } = await inProcess(broken, { what }, { ...made, env: {} });
    const codes = answer.issues.map(issue => issue.code);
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
    output: z.object({}),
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
  const { answer } = await called(spec, { runner, input: {} }, { ...made, env: {} }, step =>
    lineStep(step, 'named'),
  );
  const issues = answer.issues;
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

test('the dry run, replace and a moved root come as fields of the input', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const around = { ...made, env: {} };
  const file = join(made.home, '.notes/notes/b.md');
  const dry = await inProcess(add, { name: 'b', dryRun: true }, around);
  assert.deepEqual([dry.answer.ok, dry.answer.code], [true, 'PLANNED']);
  assert.equal(existsSync(file), false);
  const real = await inProcess(add, { name: 'b', dryRun: false }, around);
  assert.deepEqual([real.answer.ok, real.answer.code], [true, 'APPLIED']);
  assert.equal(existsSync(file), true);
  for (const input of [
    { name: 'b', text: 'y' },
    { name: 'b', text: 'y', replace: false },
  ]) {
    assert.equal((await inProcess(add, input, around)).answer.ok, false);
  }
  const replaced = await inProcess(add, { name: 'b', text: 'y', replace: true }, around);
  assert.deepEqual([replaced.answer.ok, replaced.answer.code], [true, 'APPLIED']);
  assert.equal(readFileSync(file, 'utf8'), 'y');
  const moved = join(made.directory, 'moved');
  mkdirSync(moved);
  const counted = await inProcess(count, { home: moved }, around);
  assert.deepEqual(counted.answer.result, { notes: 0 });
});

test('a list takes fields as an array of names and its cursor as cursor, never as page', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const around = { ...made, env: {} };
  const first = await inProcess(pages, {}, around);
  assert.deepEqual(first.answer.result, { items: [{ name: 'at ', size: 1 }] });
  const second = await inProcess(pages, { cursor: '2' }, around);
  assert.deepEqual(second.answer.result, { items: [{ name: 'at 2', size: 1 }] });
  const cut = await inProcess(pages, { cursor: 'c2', fields: ['name'] }, around);
  assert.deepEqual(cut.answer.result, { items: [{ name: 'at c2' }] });
  const paged = await inProcess(pages, { page: '2' }, around);
  assert.deepEqual(
    paged.answer.issues.map(issue => [issue.code, issue.path]),
    [['INVALID_INPUT', 'page']],
  );
  const { answer } = await inProcess(pages, { fields: ['nmae'] }, around);
  assert.deepEqual([answer.ok, answer.action], [false, 'fix']);
  const issues = answer.issues.map(issue => [issue.code, issue.path]);
  assert.deepEqual(issues, [['NOT_IN_LIST', 'fields']]);
});

test('a wrong value of a field of adx is refused at the field, before anything runs', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const cases = [
    [add, 'add', { name: 'c', dryRun: 'yes' }, 'dryRun'],
    [add, 'add', { name: 'c', dryRun: null }, 'dryRun'],
    [add, 'add', { name: 'c', dryRun: undefined }, 'dryRun'],
    [add, 'add', { name: 'c', replace: 1 }, 'replace'],
    [add, 'add', { name: 'c', home: 1 }, 'home'],
    [pages, 'pages', { cursor: 2 }, 'cursor'],
    [pages, 'pages', { fields: 'name' }, 'fields'],
    [pages, 'pages', { fields: [] }, 'fields'],
  ] as const;
  for (const [command, words, input, field] of cases) {
    const { answer } = await inProcess(command, input, { ...made, env: {} });
    assert.deepEqual(
      [answer.ok, answer.action, answer.state],
      [false, 'fix', 'Nothing was changed.'],
    );
    const issues = answer.issues;
    assert.ok(issues.length > 0);
    for (const issue of issues) {
      assert.deepEqual(
        [issue.code, issue.path, issue.next[0]?.command],
        ['INVALID_INPUT', field, `notes schema ${words}`],
      );
    }
  }
  assert.equal(existsSync(join(made.home, '.notes/notes/c.md')), false);
});

test('a field of adx the command does not take is an unknown field of its input', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const around = { ...made, env: {} };
  const cases = [
    [count, { dryRun: true }, 'dryRun'],
    [count, { dryRun: false }, 'dryRun'],
    [count, { replace: true }, 'replace'],
    [fixed, { fields: ['notes'] }, 'fields'],
    [count, { assets: '/tmp' }, 'assets'],
    [count, { input: '{}' }, 'input'],
    [count, { output: 'json' }, 'output'],
    [count, { help: true }, 'help'],
    [fixed, { replace: true }, 'replace'],
  ] as const;
  for (const [command, input, field] of cases) {
    const { answer } = await inProcess(command, input, around);
    assert.deepEqual([answer.ok, answer.action], [false, 'fix']);
    const issues = answer.issues;
    assert.ok(issues.length > 0);
    for (const issue of issues)
      assert.deepEqual([issue.code, issue.path], ['INVALID_INPUT', field]);
  }
  const input = JSON.parse('{"name":"d","__proto__":{"dryRun":true}}');
  const { answer } = await inProcess(add, input, around);
  assert.equal(answer.ok, false);
  const issues = answer.issues;
  assert.ok(issues.length > 0);
  assert.ok(issues.every(issue => issue.code === 'INVALID_INPUT'));
  assert.equal(existsSync(join(made.home, '.notes/notes/d.md')), false);
});

test('a field of the command that has the name of an option it does not take reaches its handler', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const { answer } = await inProcess(turn, { cursor: 2 }, { ...made, env: {} });
  assert.deepEqual(answer.result, { turned: 2 });
});

test('a writer that refuses after a real run is answered as its bug, with the state the call left', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const spec = specOf(notes);
  const runner = runnerOf(noted);
  assert.ok(spec !== undefined && runner !== undefined);
  // personStep writes no step to a command, so as the writer of this call it refuses
  const around = { ...made, env: {} };
  const { answer, err } = await called(spec, { runner, input: { name: 'b' } }, around, personStep);
  assert.deepEqual(
    [answer.ok, answer.action, answer.state, answer.result],
    [false, 'bug', 'Written: notes/b.md.', null],
  );
  assert.deepEqual(
    answer.issues.map(issue => [issue.code, issue.message, issue.next]),
    [
      [
        'INTERNAL_ERROR',
        'a step names the command that counts the notes, and no way writes it where no tool answers',
        [],
      ],
    ],
  );
  assert.match(err, /the call was refused with INTERNAL_ERROR/);
  assert.equal(existsSync(join(made.home, '.notes/notes/b.md')), true);
});
