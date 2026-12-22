import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { code, effect, global, read, stored, tool, Written } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { LineStep } from '#command';
import { answerSchema } from '#core';
import { answerIn } from '../utils/answer.ts';
import { program, scratch } from '../utils/program.ts';

const CODES = fileURLToPath(new URL('../fixtures/codes.program.ts', import.meta.url));

const Person = z.object({
  name: z.string().describe('who to greet'),
  lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
});
const Team = z.object({ title: z.string(), lead: Person });
const Profile = z.object({ cv: z.string() });
const Cat = z.object({ kind: z.literal('cat'), lives: z.number() });
const Dog = z.object({ kind: z.literal('dog'), name: z.string() });
const Friend = stored('friend', 2, z.object({ langs: z.array(z.string()) })).migrate(
  1,
  z.object({ lang: z.string() }),
  old => ({ langs: [old.lang] }),
);

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
  }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

const greetAll = read({
  description: 'greets several people',
  input: z.object({
    people: z.array(Person).describe('the people to greet'),
    teams: z.array(Team).optional(),
    guest: Person.optional(),
    note: z.object({ text: z.string() }).optional(),
    pet: z.discriminatedUnion('kind', [Cat, Dog]).optional(),
    pair: z.tuple([z.string(), Person]).optional(),
    parsed: z.preprocess(value => value, Person).optional(),
    vip: Person.describe('a copy, which is not registered').optional(),
    tags: z.record(z.string(), z.string()).optional(),
    extra: z.looseObject({ id: z.string() }).optional(),
  }),
  example: { people: [{ name: 'Ada' }] },
  output: z.object({ greeted: z.number() }),
  run: ({ people }) => ({ greeted: people.length }),
});

const setProfile = effect({
  description: 'sets a profile',
  input: z.object({ name: z.string() }),
  example: { name: 'ada' },
  plan: { output: z.object({ name: z.string() }), run: ({ name }) => ({ name }) },
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  schemas: { person: Person, team: Team, profile: Profile, cat: Cat },
  stored: [Friend],
  commands: { greet, 'greet-all': greetAll, profile: { set: setProfile } },
});

const answerOf = async (tool: typeof hello, ...argv: string[]) => {
  const { exitCode, stdout } = await run(tool, argv);
  return { exitCode, ...answerIn(stdout, z.unknown()) };
};

const Overview = z.object({
  commands: z.array(z.object({ command: z.string(), description: z.string(), input: z.unknown() })),
  schemas: z.array(z.strictObject({ name: z.string() })),
  stored: z.array(z.object({ name: z.string(), version: z.number() })),
  actions: z.record(z.string(), z.object({ exitCode: z.number(), description: z.string() })),
  codes: z.array(z.object({ code: z.string(), action: z.string(), hint: z.string() })),
});

// prettier-ignore
const STEP = { type: 'object', properties: { description: { type: 'string' }, command: { type: 'string' }, requires: { type: 'array', items: { type: 'string' } } }, required: ['description'], additionalProperties: false };
// prettier-ignore
const VALUE = { type: 'object', properties: { value: { type: 'string' }, description: { type: 'string' } }, required: ['value'], additionalProperties: false };
// prettier-ignore
const ISSUE = { type: 'object', properties: { code: { type: 'string' }, path: { type: 'string' }, message: { type: 'string' }, hint: { type: 'string' }, values: { maxItems: 50, type: 'array', items: VALUE }, next: { type: 'array', items: STEP } }, required: ['code', 'message', 'hint', 'next'], additionalProperties: false };
// prettier-ignore
const AROUND = {
  $schema: 'https://json-schema.org/draft/2020-12/schema', type: 'object',
  properties: { ok: { type: 'boolean' }, code: { type: 'string', enum: ['OK', 'PLANNED', 'APPLIED', 'REFUSED'] }, action: { type: 'string', enum: ['none', 'fix', 'retry', 'ask', 'bug'] }, state: { type: 'string' }, result: {}, issues: { type: 'array', items: ISSUE }, next: { type: 'array', items: STEP } },
  required: ['ok', 'code', 'action', 'state', 'result', 'issues', 'next'], additionalProperties: false,
};

// The whole object with the fields it always has, or a cut of it.
const wholeOrCut = (object: Record<string, unknown>, required: string[]) => ({
  anyOf: [{ ...object, required }, object],
});

test('schema alone names the tool as the start answer does, every command with its input, the schemas, the stored kinds with their versions, the actions and the codes', async () => {
  const { exitCode, stdout } = await run(hello, ['schema']);
  const schema = answerIn(stdout, Overview).result;
  assert.equal(exitCode, 0);
  assert.deepEqual(
    schema?.commands.map(c => c.command),
    ['hello greet', 'hello greet-all', 'hello profile set'],
  );
  assert.deepEqual(schema?.commands[0]?.input, {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'object',
    properties: {
      name: { type: 'string', description: 'who to greet' },
      lang: {
        type: 'string',
        enum: ['en', 'de', 'eo'],
        default: 'en',
        description: 'the language code',
      },
    },
    required: ['name'],
  });
  assert.deepEqual(schema?.schemas, [
    { name: 'person' },
    { name: 'team' },
    { name: 'profile' },
    { name: 'cat' },
  ]);
  assert.deepEqual(schema?.stored, [{ name: 'friend', version: 2 }]);
  assert.deepEqual(schema?.actions.ask, {
    exitCode: 1,
    description: 'only the person can solve it: stop and ask',
  });
  assert.deepEqual(
    Object.entries(schema?.actions ?? {}).map(([action, { exitCode }]) => [action, exitCode]),
    [
      ['none', 0],
      ['fix', 1],
      ['ask', 1],
      ['retry', 1],
      ['bug', 2],
    ],
  );
  assert.deepEqual(schema?.codes[0], {
    code: 'UNKNOWN_COMMAND',
    action: 'fix',
    hint: 'Use a command the tool lists',
  });
  const codes = schema?.codes.map(c => [c.code, c.action]);
  assert.deepEqual(
    ['INVALID_INPUT', 'MISSING_INPUT', 'INPUT_TOO_LARGE', 'NEWER_VERSION', 'DECLARATION'].map(
      name => codes?.find(([code]) => code === name),
    ),
    [
      ['INVALID_INPUT', 'fix'],
      ['MISSING_INPUT', 'fix'],
      ['INPUT_TOO_LARGE', 'fix'],
      ['NEWER_VERSION', 'ask'],
      ['DECLARATION', 'bug'],
    ],
  );
  const { result } = await answerOf(hello, 'schema');
  assert.deepEqual(Object.keys(result ?? {}).slice(0, 5), [
    'name',
    'version',
    'description',
    'skill',
    'commands',
  ]);
  const started = (await answerOf(hello)).result;
  const Named = z.object({
    name: z.string(),
    version: z.string(),
    description: z.string(),
    skill: z.string().nullable(),
  });
  assert.deepEqual(Named.parse(result), Named.parse(started));
  assert.deepEqual(Named.parse(result), {
    name: 'hello',
    version: '0.1.0',
    description: 'greets people',
    skill: null,
  });
});

test('schema lists none first among the actions, with exit code 0', async () => {
  const { result } = answerIn((await run(hello, ['schema'])).stdout, z.any());
  assert.deepEqual(Object.keys(result.actions), ['none', 'fix', 'ask', 'retry', 'bug']);
  assert.deepEqual(result.actions.none.exitCode, 0);
});

test('answer of schema <command> is one object with the seven keys required', async () => {
  const { result } = answerIn((await run(hello, ['schema', 'greet'])).stdout, z.any());
  assert.deepEqual(result.answer.required, [
    'ok',
    'code',
    'action',
    'state',
    'result',
    'issues',
    'next',
  ]);
  assert.deepEqual(result.answer.properties.code.enum, ['OK', 'PLANNED', 'APPLIED', 'REFUSED']);
  assert.deepEqual(result.answer.properties.action.enum, ['none', 'fix', 'retry', 'ask', 'bug']);
  assert.deepEqual(result.answer.properties.result.anyOf.at(-1), { type: 'null' });
  assert.equal('applied' in result.answer.properties, false);
});

test('schema alone names the options adx gives each kind of command, and the limits a call meets', async () => {
  const Shared = z.object({
    options: z.array(z.object({ option: z.string(), type: z.string(), for: z.string() })),
    limits: z.array(z.object({ limit: z.string(), most: z.number(), unit: z.string() })),
  });
  const schema = answerIn((await run(hello, ['schema'])).stdout, Shared).result;
  assert.deepEqual(
    schema?.options.map(o => [o.option, o.type, o.for]),
    [
      ['--input', 'json', 'every command'],
      ['--output', 'string', 'every command'],
      ['--help', 'boolean', 'every command'],
      ['--dry-run', 'boolean', 'every effect'],
      ['--replace', 'boolean', 'every effect without replace: false or always'],
      ['--cursor', 'string', 'every list'],
      ['--fields', 'string', 'every list and every read'],
    ],
  );
  assert.deepEqual(
    schema?.limits.map(l => [l.limit, l.most, l.unit]),
    [
      ['stdin', 1_048_576, 'characters'],
      ['page', 50, 'items'],
      ['issue values', 50, 'values'],
      ['changes', 20, 'entries'],
      ['changes file', 1_048_576, 'bytes'],
      ['name', 255, 'bytes'],
      ['server response', 16_777_216, 'bytes'],
      ['server timeout', 30_000, 'milliseconds'],
      ['server redirects', 5, 'redirects'],
      ['server retries', 3, 'tries'],
      ['server pause', 200, 'milliseconds'],
    ],
  );
});

test("schema lists the tool's own codes after adx's, and one made the same way twice once", async () => {
  const noTicket = code('TICKET_NOT_FOUND', 'fix', 'Use a key the list command answers');
  code('TICKET_NOT_FOUND', 'fix', 'Use a key the list command answers');
  const show = read({
    description: 'x',
    output: z.object({ ticket: z.string() }),
    run: () => ({ ticket: noTicket.issue('The tracker has no such ticket').code }),
  });
  const tracker = tool({ name: 'tracker', version: '0.1.0', description: 'x', commands: { show } });
  const { stdout } = await run(tracker, ['schema']);
  const names = (answerIn(stdout, Overview).result?.codes ?? []).map(c => c.code);
  assert.deepEqual(
    [names.filter(name => name === 'TICKET_NOT_FOUND').length, names.at(-1)],
    [1, 'TICKET_NOT_FOUND'],
  );
  assert.equal(names.indexOf('TICKET_NOT_FOUND') > names.indexOf('INTERNAL_ERROR'), true);
});

// One registry per process, so the program runs alone: its codes would break every tool here.
test('a code made twice with another action or hint, named like one of adx, or without the form of a code, is a DECLARATION error', async t => {
  const home = await scratch(t);
  const { exitCode, stdout } = await program(CODES, ['schema'], { home });
  assert.deepEqual(
    [exitCode, answerIn(stdout, z.unknown()).issues.map(i => i.code)],
    [2, ['DECLARATION', 'DECLARATION', 'DECLARATION', 'DECLARATION']],
  );
});

test('schema of a command shows its input as JSON Schema, what it takes and its example', async () => {
  const { exitCode, result } = await answerOf(hello, 'schema', 'greet');
  assert.equal(exitCode, 0);
  // strict, so a key beside these fails, such as a schema of the result outside answer
  const Shown = z.strictObject({
    command: z.string(),
    description: z.string(),
    input: z.object({ required: z.array(z.string()) }),
    options: z.array(
      z.object({
        option: z.string().optional(),
        field: z.string().optional(),
        lists: z.boolean().optional(),
      }),
    ),
    example: z.unknown(),
    answer: z.object({
      properties: z.object({
        result: z.object({
          anyOf: z.tuple([
            z.object({
              anyOf: z.array(z.object({ properties: z.record(z.string(), z.unknown()) })),
            }),
            z.object({ type: z.literal('null') }),
          ]),
        }),
      }),
    }),
  });
  const shown = Shown.parse(result);
  const keys = Object.keys(shown.answer.properties.result.anyOf[0].anyOf[0]?.properties ?? {});
  const lists = shown.options.filter(o => o.lists === true).map(o => o.field);
  assert.deepEqual(
    [shown.command, shown.input.required, lists, keys, shown.example],
    ['hello greet', ['name'], ['lang'], ['greeting'], { name: 'Ada' }],
  );
  assert.deepEqual(
    shown.options.map(o => o.option),
    ['--name', '--lang', '--input', '--output', '--help', '--fields'],
  );
});

test('schema of a command shows the schema of its whole answer, the result whole or as --fields may cut it', async () => {
  const Shown = z.object({ answer: z.record(z.string(), z.unknown()) });
  const answerOfSchema = async (...words: string[]) =>
    Shown.parse((await answerOf(hello, 'schema', ...words)).result).answer;
  const greeting = {
    type: 'object',
    properties: { greeting: { type: 'string' } },
    additionalProperties: false,
  };
  const answer = await answerOfSchema('greet');
  // built before deepEqual, which narrows answer to the type of the expected value
  const schema = z.fromJSONSchema(answer);
  assert.deepEqual(answer, {
    ...AROUND,
    properties: {
      ...AROUND.properties,
      result: { anyOf: [wholeOrCut(greeting, ['greeting']), { type: 'null' }] },
    },
  });
  const calls = [
    ['greet', '--name', 'Ada'],
    ['greet', '--name', 'Ada', '--fields', 'greeting'],
    ['greet'],
  ];
  for (const argv of calls) {
    const { stdout } = await run(hello, argv);
    assert.ok(schema.safeParse(JSON.parse(stdout)).success, argv.join(' '));
  }
  // an issue that names fifty values is an answer of adx, and one that names fifty-one is none
  const refused = JSON.parse((await run(hello, ['greet'])).stdout);
  const naming = (count: number) => ({
    ...refused,
    issues: [
      { ...refused.issues[0], values: Array.from({ length: count }, () => ({ value: 'a' })) },
    ],
  });
  const written = answerSchema(z.unknown(), LineStep);
  assert.deepEqual(
    [50, 51].map(count => written.safeParse(naming(count)).success),
    [true, false],
  );
});

test('the answer schema cuts the result where --fields cuts it, keeps a null the read may answer and the descriptions, and cuts a refined object', async () => {
  const Code = z.object({ code: z.string(), name: z.string() });
  const codes = tool({
    name: 'codes',
    version: '0.1.0',
    description: 'names codes',
    commands: {
      codes: read({
        description: 'lists every code',
        output: z.array(Code),
        run: () => [{ code: 'a', name: 'A' }],
      }),
      maybe: read({
        description: 'finds one code',
        output: z.object({ code: z.string() }).nullable(),
        run: () => ({ code: 'a' }),
      }),
      range: read({
        description: 'shows one range',
        output: z
          .object({ from: z.number(), to: z.number() })
          .refine(range => range.from <= range.to),
        run: () => ({ from: 1, to: 2 }),
      }),
      fixed: read({
        description: 'shows one fixed code',
        output: Code.readonly(),
        run: () => ({ code: 'a', name: 'A' }),
      }),
      some: read({
        description: 'lists some codes',
        output: z.array(z.object({ code: z.string() }).optional()),
        run: () => [{ code: 'a' }],
      }),
      word: read({ description: 'says one word', output: z.string(), run: () => 'a' }),
      defaulted: read({
        description: 'shows one code or the default',
        output: z.object({ code: z.string() }).default({ code: 'a' }),
        run: () => ({ code: 'a' }),
      }),
      caught: read({
        description: 'shows one code or the fallback',
        output: z.object({ code: z.string() }).catch({ code: 'z' }),
        run: () => ({ code: 'a' }),
      }),
      described: read({
        description: 'lists the codes with their texts',
        output: z.array(z.object({ code: z.string() }).describe('one code')).describe('every code'),
        run: () => [{ code: 'a' }],
      }),
      partly: read({
        description: 'shows one code with what it may lack',
        output: z.object({
          code: z.string(),
          note: z.string().optional(),
          tone: z.string().default('plain'),
        }),
        run: () => ({ code: 'a' }),
      }),
    },
  });
  const Shown = z.object({ answer: z.record(z.string(), z.unknown()) });
  const item = {
    type: 'object',
    properties: { code: { type: 'string' }, name: { type: 'string' } },
    additionalProperties: false,
  };
  const found = {
    type: 'object',
    properties: { code: { type: 'string' } },
    additionalProperties: false,
  };
  const range = {
    type: 'object',
    properties: { from: { type: 'number' }, to: { type: 'number' } },
    additionalProperties: false,
  };
  const described = {
    type: 'array',
    description: 'every code',
    items: wholeOrCut({ ...found, description: 'one code' }, ['code']),
  };
  // a default always answers, an optional field may be missing
  const partly = {
    type: 'object',
    properties: {
      code: { type: 'string' },
      note: { type: 'string' },
      tone: { default: 'plain', type: 'string' },
    },
    additionalProperties: false,
  };
  // the answer's result takes null beside the command's own: a string as a second type, any other
  // schema as a second branch of anyOf
  const orNull = (result: unknown) => ({ anyOf: [result, { type: 'null' }] });
  const results: [string, unknown][] = [
    ['codes', orNull({ type: 'array', items: wholeOrCut(item, ['code', 'name']) })],
    ['maybe', orNull({ anyOf: [wholeOrCut(found, ['code']), { type: 'null' }] })],
    ['range', orNull(wholeOrCut(range, ['from', 'to']))],
    ['fixed', orNull(wholeOrCut(item, ['code', 'name']))],
    ['some', orNull({ type: 'array', items: wholeOrCut(found, ['code']) })],
    ['word', { type: ['string', 'null'] }],
    // a default and a catch keep the form of the value, so the object is cut
    ['defaulted', orNull(wholeOrCut(found, ['code']))],
    ['caught', orNull(wholeOrCut(found, ['code']))],
    ['described', orNull(described)],
    ['partly', orNull(wholeOrCut(partly, ['code', 'tone']))],
  ];
  for (const [name, result] of results) {
    const answer =
      answerIn((await run(codes, ['schema', name])).stdout, Shown).result?.answer ?? {};
    // built before deepEqual, which narrows answer to the type of the expected value
    const schema = z.fromJSONSchema(answer);
    assert.deepEqual(answer, { ...AROUND, properties: { ...AROUND.properties, result } }, name);
    // word has no field to cut and range no field code, so their answers are refusals, which fit too
    const { stdout } = await run(codes, [name, '--fields', 'code']);
    assert.ok(schema.safeParse(JSON.parse(stdout)).success, `${name} --fields code`);
  }
});

test('a read is cut by the side of its output that comes out: a pipe into an object has its fields, a transform has none, and of a cut only the whole form keeps its id', async () => {
  const Person = z.object({ first: z.string(), last: z.string() });
  const joined = (p: { first: string; last: string }) => ({ name: `${p.first} ${p.last}` });
  const people = tool({
    name: 'people',
    version: '0.1.0',
    description: 'names people',
    commands: {
      named: read({
        description: 'names one person',
        output: Person.transform(joined),
        run: () => ({ first: 'Ada', last: 'Lovelace' }),
      }),
      piped: read({
        description: 'names one person, checked',
        output: Person.transform(joined).pipe(z.object({ name: z.string() })),
        run: () => ({ first: 'Ada', last: 'Lovelace' }),
      }),
      crowd: read({
        description: 'names every person, checked',
        output: z.array(Person.transform(joined).pipe(z.object({ name: z.string() }))),
        run: () => [{ first: 'Ada', last: 'Lovelace' }],
      }),
      early: read({
        description: 'names one person, read first',
        output: z.preprocess(value => value, z.object({ name: z.string() })),
        run: () => ({ name: 'Ada Lovelace' }),
      }),
      back: read({
        description: 'names one person as a text',
        output: z
          .object({ name: z.string() })
          .pipe(z.object({ name: z.string() }).transform(p => p.name)),
        run: () => ({ name: 'Ada Lovelace' }),
      }),
      shouted: read({
        description: 'shouts one name',
        output: z.object({ name: z.string().transform(s => s.toUpperCase()), age: z.number() }),
        run: () => ({ name: 'Ada', age: 36 }),
      }),
      pair: read({
        description: 'shows one pair',
        output: z.object({ a: z.string(), b: z.string() }).meta({ id: 'Pair' }),
        run: () => ({ a: 'x', b: 'y' }),
      }),
    },
  });
  const Shown = z.object({ answer: z.record(z.string(), z.unknown()) });
  const answerOfSchema = async (name: string) =>
    answerIn((await run(people, ['schema', name])).stdout, Shown).result?.answer;
  const answerOf = async (...argv: string[]) =>
    answerIn((await run(people, argv)).stdout, z.unknown());
  // the transform may answer any value, so --fields offers none and refuses a name
  assert.deepEqual((await answerOf('named', '--fields')).result, { option: 'fields', values: [] });
  assert.deepEqual(
    (await answerOf('named', '--fields', 'first')).issues.map(i => [i.code, i.path]),
    [['NOT_IN_LIST', 'fields']],
  );
  assert.deepEqual((await answerOf('named')).result, { name: 'Ada Lovelace' });
  const around = (result: unknown) => ({
    ...AROUND,
    properties: { ...AROUND.properties, result: { anyOf: [result, { type: 'null' }] } },
  });
  assert.deepEqual(await answerOfSchema('named'), around({}));
  // the side a pipe gives out is an object again, so its fields are cut
  const fields = { option: 'fields', values: [{ value: 'name' }] };
  const cut = {
    type: 'object',
    properties: { name: { type: 'string' } },
    additionalProperties: false,
  };
  for (const name of ['piped', 'crowd', 'early']) {
    assert.deepEqual((await answerOf(name, '--fields')).result, fields, name);
  }
  assert.deepEqual((await answerOf('piped', '--fields', 'name')).result, { name: 'Ada Lovelace' });
  assert.deepEqual((await answerOf('crowd', '--fields', 'name')).result, [
    { name: 'Ada Lovelace' },
  ]);
  assert.deepEqual(await answerOfSchema('piped'), around(wholeOrCut(cut, ['name'])));
  assert.deepEqual(
    await answerOfSchema('crowd'),
    around({ type: 'array', items: wholeOrCut(cut, ['name']) }),
  );
  // a pipe that ends in a transform may answer any value again
  assert.deepEqual((await answerOf('back', '--fields')).result, { option: 'fields', values: [] });
  assert.deepEqual(await answerOfSchema('back'), around({}));
  // a transform on one field keeps the object, so its keys are cut
  const shouted = {
    type: 'object',
    properties: { name: {}, age: { type: 'number' } },
    additionalProperties: false,
  };
  assert.deepEqual(await answerOfSchema('shouted'), around(wholeOrCut(shouted, ['name', 'age'])));
  const pair = {
    type: 'object',
    properties: { a: { type: 'string' }, b: { type: 'string' } },
    additionalProperties: false,
  };
  // the whole form is the schema of that id; the cut form is not, so it stands inline
  assert.deepEqual(await answerOfSchema('pair'), {
    ...around({ anyOf: [{ $ref: '#/$defs/Pair' }, pair] }),
    $defs: { Pair: { ...pair, required: ['a', 'b'] } },
  });
});

test('schema of an effect shows the answer of either run: what plan answers, and what apply adds as optional', async () => {
  const note = effect({
    description: 'writes a note',
    plan: { output: Written, run: () => ({ file: 'n.md', bytes: 1, replaces: false }) },
  });
  const filing = {
    description: 'files a ticket',
    plan: {
      output: z.object({ project: z.string(), title: z.string(), labels: z.array(z.string()) }),
      run: () => ({ project: 'web', title: 'Pay', labels: ['bug'] }),
    },
    apply: {
      output: z.object({ ticket: z.object({ id: z.string() }) }),
      run: () => ({ ticket: { id: 'T-1' } }),
      verify: () => note.step(),
    },
  };
  const declared = tool({
    name: 'desk',
    version: '0.1.0',
    description: 'files',
    commands: {
      note,
      file: effect(filing),
      // a loose plan.output takes other keys, and the answer of either run keeps them
      loose: effect({
        description: 'files a name',
        plan: {
          output: z.looseObject({ name: z.string() }).describe('the filed name'),
          run: () => ({ name: 'Pay', extra: 1 }),
        },
      }),
    },
  });
  const Shown = z.object({ answer: z.record(z.string(), z.unknown()) });
  const answerOfSchema = async (kit: Parameters<typeof run>[0], name: string) =>
    answerIn((await run(kit, ['schema', name])).stdout, Shown).result?.answer ?? {};
  // prettier-ignore
  const written = { type: 'object', properties: { file: { type: 'string' }, bytes: { type: 'number' }, replaces: { type: 'boolean' }, unchanged: { type: 'boolean', const: true }, changes: { type: 'object', properties: { added: { type: 'array', items: { type: 'string' } }, changed: { type: 'array', items: { type: 'string' } }, removed: { type: 'array', items: { type: 'string' } }, more: { type: 'number' } }, required: ['added', 'changed', 'removed', 'more'], additionalProperties: false } }, required: ['file', 'bytes', 'replaces'], additionalProperties: false };
  assert.deepEqual(await answerOfSchema(declared, 'note'), {
    ...AROUND,
    properties: { ...AROUND.properties, result: { anyOf: [written, { type: 'null' }] } },
  });
  const answer = await answerOfSchema(declared, 'file');
  // built before deepEqual, which narrows answer to the type of the expected value
  const schema = z.fromJSONSchema(answer);
  // prettier-ignore
  const either = { type: 'object', properties: { project: { type: 'string' }, title: { type: 'string' }, labels: { type: 'array', items: { type: 'string' } }, ticket: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'], additionalProperties: false } }, required: ['project', 'title', 'labels'], additionalProperties: false };
  assert.deepEqual(answer, {
    ...AROUND,
    properties: { ...AROUND.properties, result: { anyOf: [either, { type: 'null' }] } },
  });
  for (const argv of [['file', '--dry-run'], ['file']]) {
    const { stdout } = await run(declared, argv);
    assert.ok(schema.safeParse(JSON.parse(stdout)).success, argv.join(' '));
  }
  const looseAnswer = await answerOfSchema(declared, 'loose');
  const looseSchema = z.fromJSONSchema(looseAnswer);
  const loose = {
    type: 'object',
    description: 'the filed name',
    properties: { name: { type: 'string' } },
    required: ['name'],
    additionalProperties: {},
  };
  assert.deepEqual(looseAnswer, {
    ...AROUND,
    properties: { ...AROUND.properties, result: { anyOf: [loose, { type: 'null' }] } },
  });
  for (const argv of [['loose', '--dry-run'], ['loose']]) {
    const { stdout } = await run(declared, argv);
    assert.ok(looseSchema.safeParse(JSON.parse(stdout)).success, argv.join(' '));
  }
});

test('schema of a command names the global fields it takes', async () => {
  const project = global({ input: z.object({ project: z.string() }), example: { project: 'web' } });
  const tracker = tool({
    name: 'tracker',
    version: '0.1.0',
    description: 'tracks',
    commands: {
      show: project.read({
        description: 'shows',
        input: z.object({ id: z.string() }),
        example: { id: 'a1' },
        values: { id: () => [{ value: 'a1' }] },
        output: z.object({}),
        run: () => ({}),
      }),
      whoami: project.read({
        description: 'names you',
        global: false,
        output: z.object({}),
        run: () => ({}),
      }),
    },
  });
  const Options = z.object({ options: z.array(z.record(z.string(), z.unknown())) });
  const Show = Options.extend({ input: z.object({ required: z.array(z.string()) }) });
  const shown = (await answerOf(tracker, 'schema', 'show')).result;
  const show = Show.parse(shown);
  // a global field and a field with a source, each marked on its own entry
  assert.deepEqual(
    show.options.filter(option => 'field' in option),
    [
      { option: '--project', field: 'project', type: 'string', required: true, global: true },
      { option: '--id', field: 'id', type: 'string', required: true, lists: true },
    ],
  );
  assert.deepEqual(show.input.required, ['project', 'id']);
  const keys = Object.keys(z.record(z.string(), z.unknown()).parse(shown));
  for (const gone of ['fields', 'lists', 'global']) assert.equal(keys.includes(gone), false, gone);
  const Whoami = Options.extend({ input: z.unknown() });
  const whoami = Whoami.parse((await answerOf(tracker, 'schema', 'whoami')).result);
  assert.deepEqual(
    whoami.options.filter(option => 'field' in option),
    [],
  );
  assert.deepEqual(whoami.input, {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'object',
    properties: {},
  });
});

test('schema of a command marks a global field with a source as global and lists on one entry', async () => {
  const project = global({
    input: z.object({ project: z.string() }),
    example: { project: 'web' },
    values: { project: () => [{ value: 'web' }] },
  });
  const tracker = tool({
    name: 'tracker',
    version: '0.1.0',
    description: 'tracks',
    commands: {
      show: project.read({ description: 'shows', output: z.object({}), run: () => ({}) }),
    },
  });
  const { result } = await answerOf(tracker, 'schema', 'show');
  const Options = z.object({ options: z.array(z.unknown()) });
  // as text, so the order of the keys of the entry counts too
  assert.equal(
    JSON.stringify(Options.parse(result).options[0]),
    JSON.stringify({
      option: '--project',
      field: 'project',
      type: 'string',
      required: true,
      global: true,
      lists: true,
    }),
  );
});

test('schema of a registered schema prints it as JSON Schema; it wins over a group of its word', async () => {
  const person = await answerOf(hello, 'schema', 'person');
  assert.equal(person.exitCode, 0);
  assert.deepEqual(person.result, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        name: { type: 'string', description: 'who to greet' },
        lang: {
          type: 'string',
          enum: ['en', 'de', 'eo'],
          default: 'en',
          description: 'the language code',
        },
      },
      required: ['name'],
    },
  });
  const profile = await answerOf(hello, 'schema', 'profile');
  assert.deepEqual(Object.keys(z.record(z.string(), z.unknown()).parse(profile.result)), [
    'schema',
  ]);
  const set = await answerOf(hello, 'schema', 'profile', 'set');
  assert.equal(z.object({ command: z.string() }).parse(set.result).command, 'hello profile set');
});

test('schema refuses a name it does not know, and any option', async () => {
  for (const argv of [
    ['schema', 'nope'],
    ['schema', 'greet', 'nope'],
    ['schema', 'toString'],
  ]) {
    const unknown = await answerOf(hello, ...argv);
    assert.deepEqual(
      [unknown.exitCode, unknown.issues.map(i => [i.code, i.next[0]?.command])],
      [1, [['UNKNOWN_COMMAND', 'hello schema']]],
    );
  }
  const option = await answerOf(hello, 'schema', 'greet', '--input', '{}');
  assert.deepEqual(
    [option.exitCode, option.issues.map(i => [i.code, i.path, i.next[0]?.command])],
    [1, [['UNKNOWN_OPTION', 'input', 'hello schema']]],
  );
});

test('an INVALID_INPUT issue names the innermost schema its part lies in, else the command', async () => {
  const cases = [
    ['{"people":[{"name":"Ada","lang":"xx"}]}', 'people.0.lang', 'hello schema person'],
    ['{"people":[],"guest":{"name":7}}', 'guest.name', 'hello schema person'],
    ['{"people":[],"teams":[{"title":"x","lead":{}}]}', 'teams.0.lead.name', 'hello schema person'],
    ['{"people":[],"teams":[{"lead":{"name":"Ada"}}]}', 'teams.0.title', 'hello schema team'],
    ['{"people":[],"note":{"text":1}}', 'note.text', 'hello schema greet-all'],
    ['{"people":"Ada"}', 'people', 'hello schema greet-all'],
    ['{"people":[],"pet":{"kind":"cat","lives":"9"}}', 'pet.lives', 'hello schema cat'],
    ['{"people":[],"pet":{"kind":"dog","name":1}}', 'pet.name', 'hello schema greet-all'],
    ['{"people":[],"pair":["a",{"name":1}]}', 'pair.1.name', 'hello schema person'],
    ['{"people":[],"parsed":{"name":1}}', 'parsed.name', 'hello schema person'],
    ['{"people":[],"vip":{"name":1}}', 'vip.name', 'hello schema greet-all'],
  ];
  for (const [json, path, command] of cases) {
    const refused = await answerOf(hello, 'greet-all', '--input', json ?? '');
    assert.deepEqual(
      [json, refused.exitCode, refused.issues.map(i => [i.code, i.path, i.next[0]?.command])],
      [json, 1, [['INVALID_INPUT', path, command]]],
    );
  }
});

test('an unknown key is refused at any depth, at its path; a record and a loose object keep theirs', async () => {
  const cases = [
    ['{"people":[{"name":"Ada","lnag":"de"}]}', 'people.0.lnag', 'hello schema person'],
    ['{"people":[],"pet":{"kind":"cat","lives":9,"age":3}}', 'pet.age', 'hello schema cat'],
    ['{"people":[],"note":{"text":"x","txet":"y"}}', 'note.txet', 'hello schema greet-all'],
    ['{"people":[],"nmae":"Ada"}', 'nmae', 'hello schema greet-all'],
  ];
  for (const [json, path, command] of cases) {
    const refused = await answerOf(hello, 'greet-all', '--input', json ?? '');
    assert.deepEqual(
      [json, refused.exitCode, refused.issues.map(i => [i.code, i.path, i.next[0]?.command])],
      [json, 1, [['INVALID_INPUT', path, command]]],
    );
  }
  const kept = '{"people":[],"tags":{"a":"b"},"extra":{"id":"x","more":1}}';
  assert.deepEqual((await answerOf(hello, 'greet-all', '--input', kept)).result, { greeted: 0 });
});

test('a name of schemas that is no word, or the word of a command, is a DECLARATION error', async () => {
  const cases: Record<string, z.ZodType>[] = [{ 'my person': Person }, { greet: Person }];
  for (const schemas of cases) {
    const broken = tool({ ...spec(), schemas });
    const answer = await answerOf(broken, 'greet', '--name', 'Ada');
    assert.deepEqual([answer.exitCode, answer.issues.map(i => i.code)], [2, ['DECLARATION']]);
  }
});

test('a command or a group named schema at the top is a DECLARATION error, schemas or a nested one is not', async () => {
  // each tool gets commands of its own, since one command in two places is a DECLARATION too
  const greet = () => spec().commands.greet;
  const hidden = [
    { greet: greet(), schema: greet() },
    { greet: greet(), schema: { show: greet() } },
  ];
  for (const commands of hidden) {
    const answer = await answerOf(tool({ ...spec(), commands }), 'greet', '--name', 'Ada');
    assert.deepEqual([answer.exitCode, answer.issues.map(i => i.code)], [2, ['DECLARATION']]);
    assert.match(answer.issues[0]?.message ?? '', /schema hides it/);
  }
  const near = tool({ ...spec(), commands: { greet: greet(), schemas: greet() } });
  assert.equal((await answerOf(near, 'schemas', '--name', 'Ada')).exitCode, 0);
  // adx's own schema takes only the first word, so a nested schema stays reachable
  const nested = tool({ ...spec(), commands: { greet: greet(), profile: { schema: greet() } } });
  assert.equal((await answerOf(nested, 'profile', 'schema', '--name', 'Ada')).exitCode, 0);
});

test('a tool code at a part keeps its own command, not the schema it lies in', async () => {
  const twice = code('NAME_TWICE', 'fix', 'Name each person once');
  const checked = read({
    description: 'greets several people',
    input: z.object({ people: z.array(Person) }),
    example: { people: [{ name: 'Ada' }] },
    output: z.object({}),
    run: ({ people }, { refuse }) =>
      people.length > 1 ? refuse(twice.at(['people', 1, 'name'], 'A person is named twice')) : {},
  });
  const tooled = tool({ ...spec(), schemas: { person: Person }, commands: { checked } });
  const refused = await answerOf(
    tooled,
    'checked',
    '--input',
    '{"people":[{"name":"a"},{"name":"b"}]}',
  );
  assert.deepEqual(
    refused.issues.map(i => [i.code, i.path, i.next[0]?.command]),
    [['NAME_TWICE', 'people.1.name', undefined]],
  );
});

// A tool of its own commands, since a command stands in one tool.
function spec() {
  const greet = read({
    description: 'greets',
    input: z.object({ name: z.string() }),
    example: { name: 'Ada' },
    output: z.object({}),
    run: () => ({}),
  });
  return { name: 'hello', version: '0.1.0', description: 'greets people', commands: { greet } };
}
