import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import {
  after,
  code,
  detailOf,
  effect,
  envUrl,
  existing,
  global,
  id,
  keyOf,
  list,
  read,
  Refused,
  remote,
  requires,
  tool,
} from '@honeyglass/adx';
import type { Source } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { RefusalError } from '@honeyglass/utils/ts';
import { answerIn } from '../utils/answer.ts';

const HEAD = 'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n';

const LANGS = [
  { value: 'en', description: 'English' },
  { value: 'de', description: 'German' },
];

const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
const noFormal = code('NO_FORMAL', 'fix', 'Greet casually');
const noShout = code('NO_SHOUT', 'fix', 'Greet quietly');
const noWhisper = code('NO_WHISPER', 'fix', 'Greet aloud');

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string(),
    lang: z.string().default('en'),
    style: z.enum(['casual', 'formal', 'loud', 'quiet']).default('casual'),
    homeTown: z.string().optional(),
    count: z.number().optional(),
  }),
  example: { name: 'Ada' },
  values: { lang: () => LANGS, homeTown: () => [{ value: 'Rome' }] },
  output: z.object({ greeting: z.string() }),
  run: ({ name, lang, style }, { refuse }) => {
    if (name === '') return refuse(blankName.at('name', 'The name holds no letter'));
    if (style === 'formal') return refuse(noFormal.at('lang', `${lang} has no formal greeting`));
    if (style === 'loud')
      return refuse(noShout.at('lang', `${lang} has no loud greeting`).next(wave.step({ name })));
    if (style === 'quiet') return refuse(noWhisper.at('lang', `${lang} has no quiet greeting`));
    return { greeting: `${lang} ${name}` };
  },
});

const tag = read({
  description: 'tags a note',
  input: z.object({
    label: z.array(z.string()),
    mood: z.array(z.enum(['calm', 'glad'])).optional(),
  }),
  example: { label: ['bug'] },
  values: { label: () => [{ value: 'bug' }, { value: 'docs' }] },
  output: z.object({ label: z.array(z.string()) }),
  run: ({ label }) => ({ label }),
});

const AddInput = z.object({ name: z.string(), lang: z.string() });

const add = effect({
  description: 'remembers a friend',
  input: AddInput,
  example: { name: 'cy', lang: 'en' },
  values: { name: existing(() => ['ada', 'bob']), lang: () => LANGS },
  plan: {
    output: AddInput,
    run: friend => friend,
  },
});

const cities: Source<{ region: string }> = ({ region }) =>
  region === undefined ? requires('region') : [{ value: `${region}-a` }];

const visit = read({
  description: 'visits a city',
  input: z.object({ region: z.string().optional(), city: z.string() }),
  example: { region: 'eu', city: 'eu-a' },
  values: { city: cities },
  output: z.object({ city: z.string() }),
  run: ({ city }) => ({ city }),
});

const gone = code('GONE', 'fix', 'Pick another friend');

const wave = read({
  description: 'waves at a friend',
  input: z.object({ name: z.string(), lang: z.string(), city: z.string().optional() }),
  example: { name: 'ada', lang: 'en' },
  output: z.object({}),
  run: (_, { refuse }) => refuse(gone.at('name', 'The friend is gone')),
});

const missed = code('MISSED', 'fix', 'Visit another city');

const leave = read({
  description: 'leaves a city',
  input: z.object({ city: z.string() }),
  example: { city: 'rome' },
  output: z.object({}),
  run: (_, { refuse }) => refuse(missed.at('city', 'The trip missed the city')),
});

// An issue below a field with a source, at a part of its value, such as a dialect of the language.
const dialect = read({
  description: 'greets in a dialect',
  input: z.object({ lang: z.string(), followed: z.boolean().default(false) }),
  example: { lang: 'en' },
  values: { lang: () => LANGS },
  output: z.object({}),
  run: ({ followed }, { refuse }) =>
    refuse((followed ? noWhisper : noFormal).at(['lang', 'dialect'], 'no such dialect')),
});

// An issue at one item of a field that holds a list, whose source says what each item may be.
const pin = read({
  description: 'pins labels',
  input: z.object({ label: z.array(z.string()) }),
  example: { label: ['bug'] },
  values: { label: () => [{ value: 'bug' }, { value: 'docs' }] },
  output: z.object({}),
  run: (_, { refuse }) => refuse(noFormal.at(['label', 1], 'the second label is taken')),
});

// A list whose items go in through --input, and an enum below a field.
const SortInput = z.object({
  keys: z.array(z.union([z.string(), z.number()])),
  pair: z.object({ tone: z.enum(['calm', 'glad']) }).optional(),
});

const sort = read({
  description: 'sorts notes',
  input: SortInput,
  example: { keys: ['bug'] },
  values: { keys: () => [{ value: 'bug' }, { value: 'docs' }] },
  output: SortInput,
  run: input => input,
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet, tag, visit, wave, leave, dialect, pin, sort, friends: { add } },
  next: [
    after(noShout, () => [greet.step()]),
    after(noWhisper, () => [greet.step()]),
    after(gone, () => [add.step().carry('name', 'lang')]),
    after(missed, () => [visit.step().carry('city')]),
  ],
});

// visit, with its source written as requires(fields, source), in a tool of the same name.
const wrappedHello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: {
    visit: read({
      description: 'visits a city',
      input: z.object({ region: z.string().optional(), city: z.string() }),
      example: { region: 'eu', city: 'eu-a' },
      values: { city: requires(['region'], ({ region }) => [{ value: `${region}-a` }]) },
      output: z.object({ city: z.string() }),
      run: ({ city }) => ({ city }),
    }),
  },
});

const project = global({
  input: z.object({ project: id() }),
  example: { project: 'web' },
  values: { project: () => [{ value: 'web' }, { value: 'shop' }] },
});

/** Each project the teams source was asked with, so a test sees it never gets an unlisted one. */
const teamsAsked: string[] = [];

const teams: Source<{ project: string }> = ({ project }) => {
  if (project === undefined) return requires('project');
  teamsAsked.push(project);
  return [{ value: `${project}-core` }];
};

const milestones: Source<{ project: string; team: string }> = ({ project, team }) => {
  if (project === undefined && team === undefined) return requires('project', 'team');
  if (project === undefined) return requires('project');
  if (team === undefined) return requires('team');
  return [{ value: `${project}/${team}/m1` }];
};

const noTicket = code('TICKET_NOT_FOUND', 'fix', 'Use a key the list answers');

const tickets = project.list({
  description: 'lists the tickets',
  input: z.object({ state: z.string().optional() }),
  item: z.object({ id: z.string() }),
  key: 'id',
  fields: [],
  run: () => ({ items: [] }),
});

const show = project.read({
  description: 'shows one ticket',
  input: z.object({ id: z.string(), state: z.string().optional() }),
  example: { id: 'CW-1' },
  values: { id: detailOf(tickets) },
  output: z.object({ id: z.string() }),
  run: ({ id }, { refuse }) =>
    id === 'CW-0' ? refuse(noTicket.at('id', `There is no ticket ${id}`)) : { id },
});

const schedule = project.effect({
  description: 'puts a ticket into a milestone',
  input: z.object({ id: z.string(), team: z.string(), milestone: z.string() }),
  example: { id: 'CW-1', team: 'web-core', milestone: 'web/web-core/m1' },
  values: { id: keyOf(tickets), team: teams, milestone: milestones },
  plan: {
    output: z.object({ id: z.string(), milestone: z.string() }),
    run: ({ id, milestone }) => ({ id, milestone }),
  },
});

// A source that reads a global field without requires(), so it sees what is checked before it.
const boards: Source<{ project: string }> = ({ project }) =>
  project === undefined ? [] : [{ value: `${project}-board` }];

const plan = project.read({
  description: 'shows a board',
  input: z.object({ board: z.string() }),
  example: { board: 'web-board' },
  values: { board: boards },
  output: z.object({ board: z.string() }),
  run: ({ board }) => ({ board }),
});

// Its own project never passed the checks of the global one, so the list of tickets lacks it.
const archive = project.read({
  description: 'picks a ticket of an archived project',
  global: false,
  input: z.object({ project: z.string(), id: z.string() }),
  example: { project: 'web', id: 'CW-1' },
  values: { id: keyOf(tickets) },
  output: z.object({ id: z.string() }),
  run: ({ id }) => ({ id }),
});

const tracker = tool({
  name: 'tracker',
  version: '1.0.0',
  description: 'files tickets',
  commands: { tickets, show, schedule, plan, archive },
});

// schedule, with its sources written as requires(fields, source), in a tool of the same name.
// A command stands in one tool, so this tool has a list of tickets of its own.
const wrappedTickets = project.list({
  description: 'lists the tickets',
  input: z.object({ state: z.string().optional() }),
  item: z.object({ id: z.string() }),
  key: 'id',
  fields: [],
  run: () => ({ items: [] }),
});

const wrappedTracker = tool({
  name: 'tracker',
  version: '1.0.0',
  description: 'files tickets',
  commands: {
    tickets: wrappedTickets,
    schedule: project.effect({
      description: 'puts a ticket into a milestone',
      input: z.object({ id: z.string(), team: z.string(), milestone: z.string() }),
      example: { id: 'CW-1', team: 'web-core', milestone: 'web/web-core/m1' },
      values: {
        id: keyOf(wrappedTickets),
        team: requires(['project'], ({ project }) => [{ value: `${project}-core` }]),
        milestone: requires(['project', 'team'], ({ project, team }) => [
          { value: `${project}/${team}/m1` },
        ]),
      },
      plan: {
        output: z.object({ id: z.string(), milestone: z.string() }),
        run: ({ id, milestone }) => ({ id, milestone }),
      },
    }),
  },
});

const boom = code('BOOM', 'fix', 'Try another value');

const flaky = read({
  description: 'reads a field whose source fails',
  input: z.object({ a: z.string(), b: z.string().optional() }),
  example: { a: 'x' },
  values: {
    a: ({ b }) => {
      if (b === 'raw') throw new TypeError('the source broke');
      throw new RefusalError({ kind: 'retry', step: 'a', reason: 'busy', next: 'call again' });
    },
  },
  output: z.object({ a: z.string() }),
  run: ({ a }) => ({ a }),
});

const refused = read({
  description: 'refuses its field',
  input: z.object({ a: z.string(), b: z.string().optional() }),
  example: { a: 'x' },
  output: z.object({}),
  run: (_, { refuse }) => refuse(boom.at('a', 'The value of a breaks the call')),
});

const broken = read({
  description: 'has a source that answers nothing',
  input: z.object({ a: z.string() }),
  example: { a: 'x' },
  values: { a: () => JSON.parse('null') },
  output: z.object({ a: z.string() }),
  run: ({ a }) => ({ a }),
});

const selfneeds = read({
  description: 'has a source that needs a field the call gave',
  input: z.object({ r: z.string().optional(), a: z.string() }),
  example: { a: 'x' },
  values: { a: () => requires('r') },
  output: z.object({ a: z.string() }),
  run: ({ a }) => ({ a }),
});

// requires as a tool without types calls it: with any arguments.
const untypedRequires = requires as unknown as (...args: unknown[]) => never;

const wrappedneeds = read({
  description: 'has a wrapped source that needs a field the wrapper gave it',
  input: z.object({ r: z.string().optional(), a: z.string() }),
  example: { a: 'x' },
  values: { a: untypedRequires(['r'], () => requires('r')) },
  output: z.object({ a: z.string() }),
  run: ({ a }) => ({ a }),
});

// Each source requires a name the command does not take: none, a typo of team, and a field of
// another command, in both forms.
const foreignneeds = read({
  description: 'has sources that require fields it does not take',
  input: z.object({
    team: z.string().optional(),
    empty: z.string().optional(),
    typo: z.string().optional(),
    foreign: z.string().optional(),
    wrappedEmpty: z.string().optional(),
    wrappedTypo: z.string().optional(),
    wrappedForeign: z.string().optional(),
  }),
  values: {
    empty: () => untypedRequires(''),
    typo: () => untypedRequires('taem'),
    foreign: () => untypedRequires('mark'),
    wrappedEmpty: untypedRequires([''], () => [{ value: 'x' }]),
    wrappedTypo: untypedRequires(['taem'], () => [{ value: 'x' }]),
    wrappedForeign: untypedRequires(['mark'], () => [{ value: 'x' }]),
  },
  output: z.object({}),
  run: () => ({}),
});

// Each source is a call of requires in neither of its two shapes; the last returns one.
const misshaped = read({
  description: 'has sources that requires made from arguments of no shape it takes',
  input: z.object({
    none: z.string(),
    number: z.string(),
    list: z.string(),
    empty: z.string(),
    mixed: z.string(),
    names: z.string(),
    extra: z.string(),
    answered: z.string(),
  }),
  example: {
    none: 'x',
    number: 'x',
    list: 'x',
    empty: 'x',
    mixed: 'x',
    names: 'x',
    extra: 'x',
    answered: 'x',
  },
  values: {
    none: untypedRequires(),
    number: untypedRequires(42),
    list: untypedRequires(['r']),
    empty: untypedRequires([], () => [{ value: 'x' }]),
    mixed: untypedRequires(['r', 42], () => [{ value: 'x' }]),
    names: untypedRequires('r', 42),
    extra: untypedRequires(['r'], () => [{ value: 'x' }], 42),
    answered: () => untypedRequires(42),
  },
  output: z.object({}),
  run: () => ({}),
});

const mark = read({
  description: 'has a value with control characters',
  input: z.object({ mark: z.string() }),
  // fits the schema; the source lists only a value the schema refuses, which the test checks
  example: { mark: 'a' },
  values: { mark: () => [{ value: 'a\u001b[31m\nb' }] },
  output: z.object({ mark: z.string() }),
  run: ({ mark }) => ({ mark }),
});

const strict = tool({
  name: 'strict',
  version: '1.0.0',
  description: 'has sources that break',
  commands: { flaky, refused, broken, selfneeds, wrappedneeds, foreignneeds, misshaped, mark },
  next: [after(boom, () => [flaky.step().carry('a', 'b')])],
});

const answerOf = async (made: typeof hello, ...argv: string[]) => {
  const { exitCode, stdout } = await run(made, argv);
  return { exitCode, ...answerIn(stdout, z.unknown()) };
};

const issuesOf = async (made: typeof hello, ...argv: string[]) => {
  const answer = await answerOf(made, ...argv);
  return answer.issues?.map(i => [i.code, i.path, i.next[0]?.command]);
};

test('an option without its value lists the values of its source, as JSON and as text', async () => {
  const { exitCode, ok, result, next } = await answerOf(hello, 'greet', '--lang');
  assert.deepEqual(
    { exitCode, ok, result, next },
    {
      exitCode: 0,
      ok: true,
      result: { option: 'lang', values: LANGS },
      next: [],
    },
  );
  const { stdout } = await run(hello, ['greet', '--name', 'Ada', '--lang'], { tty: true });
  assert.equal(stdout, `${HEAD}\nresult:\n  option  lang\n  values  en, de\n`);
  const town = await answerOf(hello, 'greet', '--home-town');
  assert.deepEqual(town.result, { option: 'home-town', values: [{ value: 'Rome' }] });
});

test('an enum is a fixed list: alone it lists its values, and a value outside is NOT_IN_LIST', async () => {
  const listed = await answerOf(hello, 'greet', '--style');
  assert.deepEqual(listed.result, {
    option: 'style',
    values: [{ value: 'casual' }, { value: 'formal' }, { value: 'loud' }, { value: 'quiet' }],
  });
  const outside = await answerOf(hello, 'greet', '--name', 'Ada', '--style', 'shy');
  assert.equal(outside.exitCode, 1);
  assert.deepEqual(
    outside.issues?.map(i => [i.code, i.path, i.next[0]?.command]),
    [['NOT_IN_LIST', 'style', 'hello greet --name Ada --style']],
  );
});

test('a value outside the list of its source is refused with the call that lists the values', async () => {
  const outside = await answerOf(hello, 'greet', '--name', 'Ada', '--lang', 'xx');
  assert.deepEqual([outside.exitCode, outside.action, outside.next], [1, 'fix', []]);
  assert.deepEqual(
    outside.issues?.map(i => [i.code, i.path, i.next[0]?.command]),
    [['NOT_IN_LIST', 'lang', 'hello greet --name Ada --lang']],
  );
  assert.deepEqual((await answerOf(hello, 'greet', '--name', 'Ada', '--lang', 'de')).result, {
    greeting: 'de Ada',
  });
});

test('each value of an array field is checked, enum or source, at its place in the list', async () => {
  assert.deepEqual(
    await issuesOf(hello, 'tag', '--label', 'bug', '--label', 'nope', '--mood', 'sad'),
    [['NOT_IN_LIST', 'mood.0', 'hello tag --label bug --label nope --mood']],
  );
  assert.deepEqual(await issuesOf(hello, 'tag', '--label', 'bug', '--label', 'nope'), [
    ['NOT_IN_LIST', 'label.1', 'hello tag --label'],
  ]);
});

test('values are checked after the schema and before the handler', async () => {
  assert.deepEqual(await issuesOf(hello, 'greet', '--lang', 'xx'), [
    ['INVALID_INPUT', 'name', 'hello schema greet'],
  ]);
  assert.deepEqual(await issuesOf(hello, 'greet', '--name', '', '--lang', 'xx'), [
    ['NOT_IN_LIST', 'lang', "hello greet --name '' --lang"],
  ]);
});

test('invoke refuses a value outside the list as the tool does', async () => {
  const answer = await greet.invoke({ name: 'Ada', lang: 'xx' });
  assert.deepEqual(
    answer.issues?.map(i => [i.code, i.next[0]?.command]),
    [['NOT_IN_LIST', 'hello greet --name Ada --lang']],
  );
});

test('a listing checks the other fields of the call against their schema first', async () => {
  assert.deepEqual(await issuesOf(hello, 'greet', '--count', 'many', '--lang'), [
    ['INVALID_INPUT', 'count', 'hello schema greet'],
  ]);
});

test('an issue at a field with a source names the call that lists its values, unless an after for its code or the issue names a step', async () => {
  assert.deepEqual(await issuesOf(hello, 'greet', '--name', 'Ada', '--style', 'formal'), [
    ['NO_FORMAL', 'lang', 'hello greet --name Ada --style formal --lang'],
  ]);
  assert.deepEqual(await issuesOf(hello, 'greet', '--name', 'Ada', '--style', 'loud'), [
    ['NO_SHOUT', 'lang', 'hello wave --name Ada'],
  ]);
  assert.deepEqual(await issuesOf(hello, 'greet', '--name', 'Ada', '--style', 'quiet'), [
    ['NO_WHISPER', 'lang', 'hello greet'],
  ]);
});

test('an issue below a field with a source names no call that lists the field, and keeps the after of its code', async () => {
  assert.deepEqual(await issuesOf(hello, 'dialect', '--lang', 'de'), [
    ['NO_FORMAL', 'lang.dialect', undefined],
  ]);
  assert.deepEqual(await issuesOf(hello, 'dialect', '--lang', 'de', '--followed'), [
    ['NO_WHISPER', 'lang.dialect', 'hello greet'],
  ]);
  // one item of a field that holds a list is the field's value, as adx's own NOT_IN_LIST says
  assert.deepEqual(await issuesOf(hello, 'pin', '--label', 'bug', '--label', 'docs'), [
    ['NO_FORMAL', 'label.1', 'hello pin --label'],
  ]);
  assert.deepEqual(await issuesOf(hello, 'tag', '--label', 'bug', '--label', 'x'), [
    ['NOT_IN_LIST', 'label.1', 'hello tag --label'],
  ]);
  // a field of --input has no option, so no call lists its values, at an item or at the field
  assert.deepEqual(await issuesOf(hello, 'sort', '--input', '{"keys":["bug","x"]}'), [
    ['NOT_IN_LIST', 'keys.1', undefined],
  ]);
  // an enum below a field is no list of the field: the schema refuses it as INVALID_INPUT, at its
  // place
  assert.deepEqual(
    await issuesOf(hello, 'sort', '--input', '{"keys":["bug"],"pair":{"tone":"sad"}}'),
    [['INVALID_INPUT', 'pair.tone', 'hello schema sort']],
  );
});

test('existing lists the names that already exist, and refuses none of them', async () => {
  const listed = await answerOf(hello, 'friends', 'add', '--name');
  assert.deepEqual(listed.result, {
    option: 'name',
    existing: [{ value: 'ada' }, { value: 'bob' }],
  });
  const { stdout } = await run(hello, ['friends', 'add', '--name'], { tty: true });
  assert.equal(stdout, `${HEAD}\nresult:\n  option    name\n  existing  ada, bob\n`);
  const taken = await answerOf(hello, 'friends', 'add', '--name', 'ada', '--lang', 'de');
  assert.deepEqual([taken.exitCode, taken.result], [0, { name: 'ada', lang: 'de' }]);
});

test('a source that needs another field refuses with MISSING_VALUE at it, before and after the schema', async () => {
  const answer = await answerOf(hello, 'visit', '--city');
  assert.deepEqual(
    [answer.exitCode, answer.action, answer.state],
    [1, 'fix', 'Nothing was changed.'],
  );
  assert.deepEqual(
    answer.issues?.map(i => [i.code, i.path, i.next[0]?.command]),
    [['MISSING_VALUE', 'region', undefined]],
  );
  const listed = await answerOf(hello, 'visit', '--region', 'north', '--city');
  assert.deepEqual(listed.result, { option: 'city', values: [{ value: 'north-a' }] });
  assert.deepEqual(await issuesOf(hello, 'visit', '--city', 'rome'), [
    ['MISSING_VALUE', 'region', undefined],
  ]);
  for (const argv of [
    ['visit', '--city'],
    ['visit', '--region', 'north', '--city'],
    ['visit', '--city', 'rome'],
    ['visit', '--region', 'north', '--city', 'north-a'],
  ]) {
    assert.deepEqual(
      await answerOf(wrappedHello, ...argv),
      await answerOf(hello, ...argv),
      argv.join(' '),
    );
  }
});

test('every field a source needs is one issue; a field whose own list needs another names no command', async () => {
  const answer = await answerOf(tracker, 'schedule', '--milestone');
  assert.deepEqual(
    answer.issues?.map(i => [i.code, i.path, i.next[0]?.command]),
    [
      ['MISSING_VALUE', 'project', 'tracker schedule --project'],
      ['MISSING_VALUE', 'team', undefined],
    ],
  );
  // the hint names the field to give first
  assert.match(answer.issues?.[1]?.hint ?? '', /--project/);
  assert.deepEqual(await issuesOf(tracker, 'schedule', '--project', 'shop', '--milestone'), [
    ['MISSING_VALUE', 'team', 'tracker schedule --project shop --team'],
  ]);
  const argv = ['schedule', '--project', 'shop', '--team', 'shop-core', '--milestone'];
  const listed = await answerOf(tracker, ...argv);
  assert.deepEqual(listed.result, {
    option: 'milestone',
    values: [{ value: 'shop/shop-core/m1' }],
  });
  const both = ['--project', 'shop', '--team', 'shop-core'];
  for (const fields of [
    ['--milestone'],
    ['--project', 'shop', '--milestone'],
    [...both, '--milestone'],
    [...both, '--id', 'CW-1', '--milestone', 'shop/shop-core/m1'],
    ['--project', 'no good', '--team'],
  ]) {
    const wrapped = await answerOf(wrappedTracker, 'schedule', ...fields);
    assert.deepEqual(wrapped, await answerOf(tracker, 'schedule', ...fields), fields.join(' '));
  }
  // a needed field the schema refuses answers the issue of the schema, and no MISSING_VALUE
  const invalid = await answerOf(wrappedTracker, 'schedule', '--project', 'no good', '--team');
  assert.deepEqual(
    invalid.issues.map(issue => [issue.code, issue.path]),
    [['INVALID_INPUT', 'project']],
  );
});

test('a global field lists the values of the source its global input names', async () => {
  const listed = await answerOf(tracker, 'tickets', '--project');
  assert.deepEqual(listed.result, {
    option: 'project',
    values: [{ value: 'web' }, { value: 'shop' }],
  });
  assert.deepEqual(await issuesOf(tracker, 'tickets', '--project', 'blog'), [
    ['NOT_IN_LIST', 'project', 'tracker tickets --project'],
  ]);
});

test('a key of a list names the list without a value, is not checked against it, and helps its issues', async () => {
  const argv = ['show', '--project', 'web', '--state', 'open', '--id'];
  assert.deepEqual(await issuesOf(tracker, ...argv), [
    ['MISSING_VALUE', 'id', 'tracker tickets --project web --state open'],
  ]);
  const shown = await answerOf(tracker, 'show', '--project', 'web', '--id', 'CW-9');
  assert.deepEqual([shown.exitCode, shown.result], [0, { id: 'CW-9' }]);
  assert.deepEqual(await issuesOf(tracker, 'show', '--project', 'web', '--id', 'CW-0'), [
    ['TICKET_NOT_FOUND', 'id', 'tracker tickets --project web'],
  ]);
  assert.deepEqual(await issuesOf(tracker, 'schedule', '--project', 'web', '--id'), [
    ['MISSING_VALUE', 'id', 'tracker tickets --project web'],
  ]);
  assert.deepEqual(await issuesOf(tracker, 'archive', '--project', 'old', '--id'), [
    ['MISSING_VALUE', 'id', 'tracker tickets'],
  ]);
});

test('a keyOf or detailOf of a list the tool does not list is a DECLARATION error at startup', async () => {
  const unlisted = list({
    description: 'lists the codes',
    item: z.object({ code: z.string() }),
    key: 'code',
    fields: ['code'],
    run: () => ({ items: [] }),
  });
  for (const ref of [keyOf(unlisted), detailOf(unlisted)]) {
    const one = read({
      description: 'shows one code',
      input: z.object({ code: z.string() }),
      example: { code: 'de' },
      values: { code: ref },
      output: z.object({ code: z.string() }),
      run: ({ code }) => ({ code }),
    });
    const made = tool({ name: 'codes', version: '1.0.0', description: 'x', commands: { one } });
    for (const argv of [['one', '--code', 'a'], ['one', '--code'], []]) {
      const answer = await answerOf(made, ...argv);
      assert.deepEqual(
        [argv, answer.exitCode, answer.issues?.map(i => i.message)],
        [
          argv,
          2,
          ['codes one takes a key of the list that lists the codes, and codes does not list it'],
        ],
      );
    }
  }
});

test('carry takes a value only when it stands in the list, is no existing name, and its source can answer', async () => {
  assert.deepEqual(await issuesOf(hello, 'wave', '--name', 'eve', '--lang', 'de'), [
    ['GONE', 'name', 'hello friends add --name eve --lang de'],
  ]);
  assert.deepEqual(await issuesOf(hello, 'wave', '--name', 'ada', '--lang', 'xx'), [
    ['GONE', 'name', 'hello friends add'],
  ]);
  assert.deepEqual(await issuesOf(hello, 'leave', '--city', 'rome'), [
    ['MISSED', 'city', 'hello visit'],
  ]);
});

test('a source that refuses while a refusal carries its field leaves the value out, and the refusal stands', async () => {
  const answer = await answerOf(strict, 'refused', '--a', 'x');
  assert.deepEqual(
    [answer.exitCode, answer.action, answer.issues?.map(i => [i.code, i.next[0]?.command])],
    [1, 'fix', [['BOOM', 'strict flaky']]],
  );
  // an error that is no refusal is a bug of the source, and flies on
  const bug = await answerOf(strict, 'refused', '--a', 'x', '--b', 'raw');
  assert.deepEqual([bug.exitCode, bug.issues?.[0]?.code], [2, 'INTERNAL_ERROR']);
});

// A cookbook tool: the menu brunch belongs to the book baking, so the recipes of grill with brunch
// cannot be listed, and the source of --recipe refuses the call with the issue that says why.
const noBook = code('NO_BOOK', 'ask', 'Create a book first');
const mismatch = code('BOOK_MISMATCH', 'fix', 'Name the book of the menu');
const unknownRecipe = code('UNKNOWN_RECIPE', 'fix', 'Pick a recipe the book holds');
const noRecipes = code('NO_RECIPES', 'ask', 'Add a recipe to the book first');
// One issue object, kept as an author may keep a constant, raised by a source and by a handler.
const EMPTY = noRecipes.at('recipe', 'The book holds no recipe');
// A refusal of kind fix that holds an issue with action ask, as its author wrote it.
const unlisted = {
  kind: 'fix',
  step: 'recipe',
  reason: 'the recipes cannot be listed',
  next: 'fix the issues and call again',
  state: 'Nothing was changed.',
} as const;
const recipes: Source<{ book: string; menu: string; recipe: string }> = (
  { book, menu },
  { refuse },
) => {
  if (book === 'nobody') return refuse(noBook.at('book', 'The data directory holds no book'));
  if (book === 'blank') return refuse(EMPTY);
  if (book === 'thrown') throw refuse(noRecipes.at('recipe', 'The book thrown holds no recipe'));
  if (book === 'held')
    throw new Refused(unlisted, [noBook.at('book', 'The book held is being moved')]);
  if (menu === 'brunch' && book !== undefined && book !== 'baking') {
    return refuse(mismatch.at('book', `brunch is a menu of baking, not of ${book}`));
  }
  return [{ value: `${book ?? 'baking'}-intro` }];
};
// The cities of a trip depend on its country.
const citiesOf: Source<{ country: string }> = ({ country }) => {
  if (country === undefined) return requires('country');
  return country === 'uk' ? [{ value: 'london' }] : [{ value: 'london' }, { value: 'paris' }];
};
const OutlineInput = z.object({
  book: z.string().optional(),
  menu: z.string().optional(),
  recipe: z.string().optional(),
});

const outline = read({
  description: 'shows a book',
  input: OutlineInput,
  values: {
    book: () => ['grill', 'baking', 'nobody', 'blank', 'thrown', 'held'].map(value => ({ value })),
    menu: () => [{ value: 'brunch' }],
    recipe: recipes,
  },
  output: OutlineInput,
  run: input => input,
});
const TripInput = z.object({ city: z.string(), country: z.string().optional() });

const trip = read({
  description: 'plans a trip',
  input: TripInput,
  example: { city: 'london', country: 'uk' },
  values: { city: citiesOf, country: () => [{ value: 'uk' }, { value: 'fr' }] },
  output: TripInput,
  run: input => input,
});
// The countries of a tour depend on its city: paris moves uk out of the list of --country.
const TourInput = z.object({ city: z.string().optional(), country: z.string() });

const tour = read({
  description: 'plans a tour',
  input: TourInput,
  example: { country: 'uk' },
  values: {
    city: () => [{ value: 'london' }, { value: 'paris' }],
    country: ({ city }) =>
      city === 'paris' ? [{ value: 'fr' }] : [{ value: 'uk' }, { value: 'fr' }],
  },
  output: TourInput,
  run: input => input,
});
// The milestones of a board lie on a server, which adx blocks while it answers a refusal.
const api = remote('api', { label: 'the api', url: envUrl('API_URL', 'https://api.example.com') });
const BoardInput = z.object({ project: z.string().optional(), milestone: z.string().optional() });

const board = read({
  description: 'shows a board',
  input: BoardInput,
  values: {
    project: () => [{ value: 'blog' }],
    milestone: async () =>
      (await api.get(['milestones'], z.array(z.string()))).map(value => ({ value })),
  },
  output: BoardInput,
  run: input => input,
});
const closed = code('CLOSED', 'fix', 'Pick another city');
const lost = code('LOST', 'fix', 'Pick another menu');
const late = code('LATE', 'fix', 'Pick another milestone');
const stay = read({
  description: 'stays in a city',
  input: z.object({ city: z.string() }),
  example: { city: 'rome' },
  output: z.object({}),
  run: (_, { refuse }) => refuse(closed.at('city', 'The city is closed')),
});
const drop = read({
  description: 'drops a menu',
  input: z.object({ menu: z.string() }),
  example: { menu: 'brunch' },
  output: z.object({}),
  run: (_, { refuse }) => refuse(lost.at('menu', 'The menu is lost')),
});
const ship = read({
  description: 'ships a project',
  input: z.object({ project: z.string() }),
  example: { project: 'blog' },
  output: z.object({}),
  run: (_, { refuse }) => refuse(late.at('project', 'The project is late')),
});
const pick = read({
  description: 'picks a recipe',
  input: z.object({ recipe: z.string() }),
  example: { recipe: 'baking-intro' },
  values: { recipe: () => [{ value: 'baking-intro' }] },
  output: z.object({}),
  run: (_, { refuse }) => refuse(EMPTY),
});
const unknownCity = code('UNKNOWN_CITY', 'fix', 'Pick a city of the trip');
const set = read({
  description: 'sets a recipe',
  input: z.object({
    book: z.string(),
    menu: z.string(),
    city: z.string().optional(),
    country: z.string().optional(),
  }),
  example: { book: 'baking', menu: 'brunch' },
  output: z.object({}),
  run: ({ city }, { refuse }) =>
    refuse(
      city === undefined
        ? unknownRecipe.at('book', 'The book has no such recipe')
        : unknownCity.at('city', `The trip has no city ${city}`),
    ),
});
const bookTool = tool({
  name: 'cookbook',
  version: '0.1.0',
  description: 'keeps recipes',
  remotes: [api],
  commands: { show: outline, trip, set, tour, board, stay, drop, ship, pick },
  next: [
    after(unknownRecipe, () => [outline.step().carry('book', 'menu').lists('recipe')]),
    after(unknownCity, () => [trip.step().carry('city', 'country')]),
    after(closed, () => [tour.step({ country: 'uk' }).carry('city')]),
    after(lost, () => [outline.step({ book: 'nobody' }).carry('menu').lists('recipe')]),
    after(late, () => [board.step().carry('project').lists('milestone')]),
  ],
});

test('a step carries the values that fit together, as one call of its command, and leaves out one that does not', async () => {
  const commandOf = async (...argv: string[]) => (await issuesOf(bookTool, ...argv))?.[0]?.[2];
  // the source of the listed field refuses grill with brunch, so brunch stays out
  assert.equal(
    await commandOf('set', '--book', 'grill', '--menu', 'brunch'),
    'cookbook show --book grill --recipe',
  );
  assert.equal(
    await commandOf('set', '--book', 'baking', '--menu', 'brunch'),
    'cookbook show --book baking --menu brunch --recipe',
  );
  // --city waits for --country, taken after it; paris is no city of uk, so paris stays out
  const trip = ['set', '--book', 'baking', '--menu', 'brunch', '--country', 'uk', '--city'];
  assert.equal(await commandOf(...trip, 'paris'), 'cookbook trip --country uk');
  assert.equal(await commandOf(...trip, 'london'), 'cookbook trip --city london --country uk');
  // paris moves the step's own uk out of its list, so paris stays out
  assert.equal(await commandOf('stay', '--city', 'paris'), 'cookbook tour --country uk');
  assert.equal(
    await commandOf('stay', '--city', 'london'),
    'cookbook tour --city london --country uk',
  );
});

test('a listing counts against a carried value only when it takes the call without the value', async () => {
  const commandOf = async (...argv: string[]) => (await issuesOf(bookTool, ...argv))?.[0]?.[2];
  // the step's own book nobody makes the listing refuse without any carried value
  assert.equal(
    await commandOf('drop', '--menu', 'brunch'),
    'cookbook show --book nobody --menu brunch --recipe',
  );
  // the source of --milestone reads a blocked remote, so it refuses whatever the step carries
  assert.equal(
    await commandOf('ship', '--project', 'blog'),
    'cookbook board --project blog --milestone',
  );
});

test('a source refuses the call with refuse, with the action of its first issue, alone and when it checks a value', async () => {
  const answered = async (...argv: string[]) => {
    const answer = await answerOf(bookTool, ...argv);
    return [
      answer.exitCode,
      answer.action,
      answer.issues?.map(i => [i.code, i.path, i.next[0]?.command]),
    ];
  };
  const grill = ['show', '--book', 'grill', '--menu', 'brunch', '--recipe'];
  assert.deepEqual(await answered(...grill), [
    1,
    'fix',
    [['BOOK_MISMATCH', 'book', 'cookbook show --menu brunch --book']],
  ]);
  assert.deepEqual(await answered(...grill, 'grill-intro'), [
    1,
    'fix',
    [['BOOK_MISMATCH', 'book', 'cookbook show --menu brunch --recipe grill-intro --book']],
  ]);
  // NO_BOOK has action ask, so the call answers ask
  assert.deepEqual(await answered('show', '--book', 'nobody', '--recipe'), [
    1,
    'ask',
    [['NO_BOOK', 'book', 'cookbook show --book']],
  ]);
  // an issue at the field whose source refused names no call that lists it: that call refused
  assert.deepEqual(await answered('show', '--book', 'blank', '--recipe'), [
    1,
    'ask',
    [['NO_RECIPES', 'recipe', undefined]],
  ]);
});

test('a thrown refusal of a source answers as a returned one, with the action its author wrote', async () => {
  const answered = async (...argv: string[]) => {
    const answer = await answerOf(bookTool, ...argv);
    return [
      answer.exitCode,
      answer.action,
      answer.issues?.map(i => [i.code, i.path, i.next[0]?.command]),
    ];
  };
  assert.deepEqual(await answered('show', '--book', 'thrown', '--recipe'), [
    1,
    'ask',
    [['NO_RECIPES', 'recipe', undefined]],
  ]);
  // the refusal has kind fix and its issue action ask: the answer keeps the kind of the refusal
  assert.deepEqual(await answered('show', '--book', 'held', '--recipe'), [
    1,
    'fix',
    [['NO_BOOK', 'book', 'cookbook show --book']],
  ]);
});

test('only the refusal of a source loses the list of its field, not the same issue raised elsewhere', async () => {
  const pickIssues = ['pick', '--recipe', 'baking-intro'];
  const own = [['NO_RECIPES', 'recipe', 'cookbook pick --recipe']];
  assert.deepEqual(await issuesOf(bookTool, ...pickIssues), own);
  assert.deepEqual(await issuesOf(bookTool, 'show', '--book', 'blank', '--recipe'), [
    ['NO_RECIPES', 'recipe', undefined],
  ]);
  // the handler raises the object the source raised, in a later call of the same process
  assert.deepEqual(await issuesOf(bookTool, ...pickIssues), own);
});

test('a value goes to the source of another field only once it stands in its own list', async () => {
  teamsAsked.length = 0;
  const argv = ['--project', 'blog', '--team', 'blog-core', '--id', 'CW-1', '--milestone', 'm'];
  assert.deepEqual(await issuesOf(tracker, 'schedule', ...argv), [
    [
      'NOT_IN_LIST',
      'project',
      'tracker schedule --id CW-1 --team blog-core --milestone m --project',
    ],
  ]);
  assert.deepEqual(await issuesOf(tracker, 'schedule', '--project', 'blog', '--team'), [
    ['NOT_IN_LIST', 'project', 'tracker schedule --project'],
  ]);
  assert.deepEqual(teamsAsked, []);
});

test('the global fields are checked first, so the source of an own field gets their values', async () => {
  const shown = await answerOf(tracker, 'plan', '--board', 'web-board', '--project', 'web');
  assert.deepEqual([shown.exitCode, shown.result], [0, { board: 'web-board' }]);
  assert.deepEqual(await issuesOf(tracker, 'plan', '--board', 'shop-board', '--project', 'web'), [
    ['NOT_IN_LIST', 'board', 'tracker plan --project web --board'],
  ]);
});

test('a source that answers neither a list nor requires() is a DECLARATION bug', async () => {
  for (const argv of [
    ['broken', '--a', 'x'],
    ['broken', '--a'],
  ]) {
    const answer = await answerOf(strict, ...argv);
    assert.deepEqual(
      [argv, answer.exitCode, answer.action, answer.issues?.map(i => i.code)],
      [argv, 2, 'bug', ['DECLARATION']],
    );
  }
});

test('a requires() that names a field the source got is a DECLARATION bug, a wrapped source too', async () => {
  for (const argv of [
    ['selfneeds', '--r', 'q', '--a', 'x'],
    ['selfneeds', '--r', 'q', '--a'],
    ['wrappedneeds', '--r', 'q', '--a', 'x'],
    ['wrappedneeds', '--r', 'q', '--a'],
  ]) {
    const answer = await answerOf(strict, ...argv);
    assert.deepEqual(
      [argv, answer.exitCode, answer.action, answer.issues?.map(i => [i.code, i.message])],
      [argv, 2, 'bug', [['DECLARATION', 'the source of a needs r, which it got']]],
    );
  }
});

test('a requires() that names no field of the command is a DECLARATION bug, a wrapped source too', async () => {
  for (const [option, field, name] of [
    ['empty', 'empty', '""'],
    ['typo', 'typo', '"taem"'],
    ['foreign', 'foreign', '"mark"'],
    ['wrapped-empty', 'wrappedEmpty', '""'],
    ['wrapped-typo', 'wrappedTypo', '"taem"'],
    ['wrapped-foreign', 'wrappedForeign', '"mark"'],
  ]) {
    const argv = ['foreignneeds', `--${option}`, 'x'];
    const answer = await answerOf(strict, ...argv);
    const line = `the source of ${field} requires ${name}, which strict foreignneeds does not take`;
    assert.deepEqual(
      [argv, answer.exitCode, answer.action, answer.issues.map(i => [i.code, i.message])],
      [argv, 2, 'bug', [['DECLARATION', line]]],
    );
  }
});

test('requires with arguments of no shape it takes is a DECLARATION bug, in values and as an answer', async () => {
  for (const field of ['none', 'number', 'list', 'empty', 'mixed', 'names', 'extra', 'answered']) {
    const argv = ['misshaped', `--${field}`];
    const answer = await answerOf(strict, ...argv);
    const line = `the source of ${field} answered no possible values and no requires()`;
    assert.deepEqual(
      [argv, answer.exitCode, answer.action, answer.issues?.map(i => [i.code, i.message])],
      [argv, 2, 'bug', [['DECLARATION', line]]],
    );
  }
});

test('a listed value at a terminal keeps to its line: line breaks and control characters are escaped', async () => {
  const { stdout } = await run(strict, ['mark', '--mark'], { tty: true });
  assert.equal(stdout, `${HEAD}\nresult:\n  option  mark\n  values  a\\u{1b}[31m\\u{a}b\n`);
});

test('an option alone lists its values only as the one thing the call asks', async () => {
  assert.deepEqual(await issuesOf(hello, 'greet', '--lang', '--home-town'), [
    ['MISSING_VALUE', 'homeTown', 'hello schema greet'],
  ]);
  assert.deepEqual(await issuesOf(hello, 'friends', 'add', '--name', '--dry-run'), [
    ['UNKNOWN_OPTION', 'dry-run', 'hello schema friends add'],
  ]);
});
