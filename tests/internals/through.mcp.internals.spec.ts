// A call in the process answered in the form of MCP, which no public API reaches yet, so the
// call is made here from adx's code, around a scratch home of its own.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import {
  code,
  detailOf,
  effect,
  envDir,
  list,
  paged,
  read,
  root,
  step,
  tool,
  Written,
} from '../../index.ts';
import { runnerOf } from '#command';
import type { Surroundings } from '#core';
import { toolStep } from '#mcp';
import { specOf } from '#tool';
import { scratch } from '../../node/scratch.ts';
import { called } from '../../tool/through.ts';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
const LANGUAGES = [
  { code: 'de', name: 'German' },
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'French' },
];
const Language = z.object({ code: z.string(), name: z.string() });
const languages = list({
  description: 'lists the languages',
  item: Language,
  key: 'code',
  fields: ['name'],
  pageSize: 2,
  run: (_, { page }) => paged(LANGUAGES, page),
});
const unknownLanguage = code('LANGUAGE_NOT_FOUND', 'fix', 'Use a key the list command answers');
const language = read({
  description: 'shows one language',
  input: z.object({ lang: z.string() }),
  example: { lang: 'de' },
  values: { lang: detailOf(languages) },
  output: Language,
  run: ({ lang }, { refuse }) =>
    LANGUAGES.find(one => one.code === lang) ??
    refuse(unknownLanguage.at('lang', `hello speaks no language ${lang}`)),
});
const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string(),
    lang: z.string().default('en'),
    loud: z.boolean().default(false),
  }),
  example: { name: 'Ada' },
  values: { lang: () => LANGUAGES.map(one => ({ value: one.code })) },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});
// A refusal whose author names a step that lists, and a step for the person behind it.
const tooLoud = code('TOO_LOUD', 'fix', 'Greet quietly');
const shout = read({
  description: 'greets one person loudly',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }, { refuse }) =>
    refuse(
      tooLoud
        .at('name', 'Nobody is greeted loudly')
        .next(greet.step({ name }).lists('lang'))
        .next(step('ask the person how loud')),
    ),
});
const add = effect({
  description: 'remembers a friend',
  input: z.object({ name: z.string(), lang: z.string() }),
  example: { name: 'ada', lang: 'de' },
  plan: {
    output: Written,
    run: (friend, { files }) =>
      files.write(
        home.file(`friends/${friend.name}.json`, { at: 'name', label: 'friend' }),
        JSON.stringify(friend),
      ),
  },
  next: (_, friend) => [greet.step({ lang: friend.lang, loud: false })],
});
const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');
const count = read({
  description: 'counts the friends',
  output: z.object({ friends: z.number() }),
  run: (_, { refuse }) =>
    refuse(
      noFriends
        .issue('No friend is stored yet')
        .next(add.step())
        .next(step('ask the person for a friend')),
    ),
});
const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  commands: { greet, shout, languages, language, friends: { add, count } },
});

function asTools(command: object, input: Readonly<Record<string, unknown>>, around: Surroundings) {
  const spec = specOf(hello);
  const runner = runnerOf(command);
  assert.ok(spec !== undefined && runner !== undefined);
  return called(spec, { runner, input }, around, toolStep);
}

test('the steps after a success name a tool with its arguments, a false value and a field still required among them', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const around = { ...made, env: {} };
  const planned = await asTools(add, { name: 'ada', lang: 'de', dryRun: true }, around);
  assert.deepEqual(
    [planned.answer.code, planned.answer.next],
    [
      'PLANNED',
      [
        {
          description: 'the same call for real',
          tool: 'friends_add',
          arguments: { name: 'ada', lang: 'de' },
        },
      ],
    ],
  );
  const applied = await asTools(add, { name: 'ada', lang: 'de' }, around);
  assert.deepEqual(
    [applied.answer.code, applied.answer.next],
    [
      'APPLIED',
      [
        {
          description: 'greets one person',
          tool: 'greet',
          arguments: { lang: 'de', loud: false },
          requires: ['name'],
        },
      ],
    ],
  );
});

test('the steps of a page give the cursor and the fields as fields, and the step to one item gives nothing', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const { answer } = await asTools(languages, { fields: ['code'] }, { ...made, env: {} });
  assert.deepEqual(answer.next, [
    {
      description: 'the following page',
      tool: 'languages',
      arguments: { fields: ['code'], cursor: '2' },
    },
    { description: 'shows one language', tool: 'language', arguments: {}, requires: ['lang'] },
  ]);
});

test('the steps of an issue take the same form: empty arguments, a step for the person, and the tool schema', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const around = { ...made, env: {} };
  const none = await asTools(count, {}, around);
  assert.deepEqual(
    none.answer.issues.map(issue => [issue.code, issue.next]),
    [
      [
        'NO_FRIENDS',
        [
          {
            description: 'remembers a friend',
            tool: 'friends_add',
            arguments: {},
            requires: ['name', 'lang'],
          },
          { description: 'ask the person for a friend' },
        ],
      ],
    ],
  );
  const wrong = await asTools(add, { name: 'ada' }, around);
  assert.deepEqual(
    wrong.answer.issues.map(issue => [issue.code, issue.path, issue.next]),
    [
      [
        'INVALID_INPUT',
        'lang',
        [
          {
            description: 'shows what friends add takes',
            tool: 'schema',
            arguments: { name: 'friends add' },
          },
        ],
      ],
    ],
  );
});

test('a root the call moved, by its field or by the variable alone, travels as the field of its name', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const moved = join(made.directory, 'moved');
  mkdirSync(moved);
  const byVariable = await asTools(count, {}, { ...made, env: { HELLO_HOME: moved } });
  const [first] = byVariable.answer.issues[0]?.next ?? [];
  assert.deepEqual(Object.keys(first?.arguments ?? {}), ['home']);
  assert.equal(basename(`${first?.arguments?.home}`), 'moved');
  const byField = await asTools(count, { home: moved }, { ...made, env: {} });
  const [second] = byField.answer.issues[0]?.next ?? [];
  assert.deepEqual(Object.keys(second?.arguments ?? {}), ['home']);
  assert.equal(basename(`${second?.arguments?.home}`), 'moved');
});

// The gap MCP has until a way without options can list: the step to the call that lists is
// left out, and the other steps of the issue stay.
test('a step that lists is left out: the values of a field, the fields of an answer, and one an author made', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const around = { ...made, env: {} };
  const outside = await asTools(greet, { name: 'Ada', lang: 'xx' }, around);
  assert.deepEqual(
    outside.answer.issues.map(issue => [issue.code, issue.path, issue.next]),
    [['NOT_IN_LIST', 'lang', []]],
  );
  const unknown = await asTools(languages, { fields: ['nope'] }, around);
  assert.deepEqual(
    unknown.answer.issues.map(issue => [issue.code, issue.path, issue.next]),
    [['NOT_IN_LIST', 'fields', []]],
  );
  const loud = await asTools(shout, { name: 'Ada' }, around);
  assert.deepEqual(
    loud.answer.issues.map(issue => [issue.code, issue.next]),
    [['TOO_LOUD', [{ description: 'ask the person how loud' }]]],
  );
});
