import { z } from 'zod';
import { code, effect, global, list, read, tool } from '@honeyglass/adx';
import type { Answer, ApplySpec, LineStep } from '@honeyglass/adx';

const project = global({
  input: z.object({ project: z.string() }),
  example: { project: 'checkout-web' },
});
const noProject = code('NO_PROJECT', 'fix', 'Pass --project');
// @ts-expect-error none is the action of a success, no code has it
code('NOTHING', 'none', 'Do nothing');
const Item = z.object({ code: z.string(), name: z.string() });

const labels = project.read({
  description: 'x',
  output: z.object({ upper: z.string() }),
  run: ({ project }) => ({ upper: project.toUpperCase() }),
});
project.list({
  description: 'x',
  item: Item,
  key: 'code',
  fields: ['name'],
  run: ({ project }) => ({ items: [{ code: project, name: project }] }),
});
project.effect({
  description: 'x',
  plan: { output: z.object({ project: z.string() }), run: ({ project }) => ({ project }) },
});

const whoami = project.read({
  description: 'x',
  global: false,
  output: z.object({ project: z.string() }),
  // @ts-expect-error project is not an input of a command with global: false
  run: ({ project }) => ({ project }),
});
project.read({
  description: 'x',
  global: false,
  output: z.object({}),
  // @ts-expect-error a refusal cannot point at a global field the command does not take
  run: (_, { refuse }) => refuse(noProject.at('project', 'The call names no project')),
});
// @ts-expect-error invoke takes no project for a command with global: false
void whoami.invoke({ project: 'checkout-web' }, {});
// @ts-expect-error a step takes no project for a command with global: false
whoami.step({ project: 'checkout-web' });
const renumber = project.read({
  description: 'x',
  global: false,
  input: z.object({ project: z.number() }),
  example: { project: 7 },
  output: z.object({ next: z.number() }),
  run: ({ project }) => ({ next: project + 1 }),
});
renumber.step({ project: 7 });
void renumber.invoke({ project: 7 });
// @ts-expect-error the own project is a number, not the global string
renumber.step({ project: 'checkout-web' });
// @ts-expect-error invoke takes the own project, a number, not the global string
void renumber.invoke({ project: 'checkout-web' });

const projects = project.read({
  description: 'x',
  global: { project: 'optional' },
  output: z.object({ only: z.string() }),
  run: ({ project }) => ({ only: project ?? 'all' }),
});
void projects.invoke({});
project.read({
  description: 'x',
  global: { project: 'optional' },
  output: z.object({ upper: z.string() }),
  // @ts-expect-error project may be undefined here
  run: ({ project }) => ({ upper: project.toUpperCase() }),
});
project.read({
  description: 'x',
  // @ts-expect-error projekt is no global field
  global: { projekt: 'optional' },
  output: z.object({}),
  run: () => ({}),
});

tool({ name: 't', version: '1', description: 'x', commands: { labels, whoami } });
const version = read({
  description: 'x',
  output: z.object({ version: z.string() }),
  run: () => ({ version: '1' }),
});
// @ts-expect-error a plain command beside commands of a global input
tool({ name: 't', version: '1', description: 'x', commands: { labels, version } });
// @ts-expect-error the tool has no global: its commands carry it
tool({ name: 't', version: '1', description: 'x', global: project, commands: { labels } });
// @ts-expect-error a tool lists its commands
tool({ name: 't', version: '1', description: 'x' });

list({
  description: 'x',
  // @ts-expect-error adx gives a list the option --cursor
  input: z.object({ cursor: z.string() }),
  example: { cursor: 'a' },
  item: z.object({ id: z.string() }),
  key: 'id',
  fields: [],
  run: () => ({ items: [], total: 0 }),
});
read({
  description: 'x',
  // @ts-expect-error a read has --fields from adx
  input: z.object({ fields: z.string() }),
  example: { fields: 'name' },
  output: Item,
  run: () => ({ code: 'de', name: 'German' }),
});
effect({
  description: 'x',
  // @ts-expect-error every effect has --dry-run from adx
  input: z.object({ dryRun: z.boolean() }),
  example: { dryRun: true },
  plan: { output: z.object({}), run: () => ({}) },
});
read({
  description: 'x',
  // @ts-expect-error every command has --help from adx
  input: z.object({ help: z.string() }),
  example: { help: 'x' },
  output: z.object({ help: z.string() }),
  run: ({ help }) => ({ help }),
});
global({
  // @ts-expect-error a global field reaches every list, which has --cursor from adx
  input: z.object({ cursor: z.string() }),
  example: { cursor: 'a' },
});
global({
  input: z.object({ page: z.number() }),
  example: { page: 1 },
});
effect({
  description: 'x',
  input: z.object({ cursor: z.string(), version: z.string() }),
  example: { cursor: 'a', version: '3' },
  plan: {
    output: z.object({ cursor: z.string(), version: z.string() }),
    run: ({ cursor, version }) => ({ cursor, version }),
  },
});

const greet = read({
  description: 'x',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});
const languages = list({
  description: 'x',
  item: Item,
  key: 'code',
  fields: ['name'],
  run: () => ({ items: [] }),
});
const add = effect({
  description: 'x',
  input: z.object({ name: z.string() }),
  example: { name: 'ada' },
  plan: { output: z.object({ name: z.string() }), run: ({ name }) => ({ name }) },
});
void add.invoke({ name: 'ada', dryRun: true }, { env: {} });
void greet.invoke({ name: 'Ada', fields: ['greeting'] });
void languages.invoke({ cursor: '2', fields: ['code'] });
// @ts-expect-error a read takes no dryRun
void greet.invoke({ name: 'Ada', dryRun: true });
// @ts-expect-error a list takes no dryRun
void languages.invoke({ dryRun: true });
// @ts-expect-error a read takes no cursor
void greet.invoke({ name: 'Ada', cursor: '2' });
// @ts-expect-error an effect takes no cursor
void add.invoke({ name: 'ada', cursor: '2' });
// @ts-expect-error the second argument holds the samples only
void add.invoke({ name: 'ada' }, { dryRun: true });
// @ts-expect-error the second argument holds the samples only, no replace
void add.invoke({ name: 'ada' }, { replace: true });
// @ts-expect-error the second argument holds the samples only, no fields
void greet.invoke({ name: 'Ada' }, { fields: ['greeting'] });
// @ts-expect-error the second argument holds the samples only, no cursor
void languages.invoke({}, { cursor: '2' });
// @ts-expect-error dryRun is a boolean
void add.invoke({ name: 'ada', dryRun: 'yes' });
read({
  description: 'x',
  // @ts-expect-error the name stays taken on every kind: adx gives an effect --dry-run
  input: z.object({ dryRun: z.boolean() }),
  example: { dryRun: true },
  output: z.object({}),
  run: () => ({}),
});

// @ts-expect-error a read with a required field and no example
read({
  description: 'x',
  input: z.object({ name: z.string() }),
  output: z.object({}),
  run: () => ({}),
});
// @ts-expect-error a list with a required field and no example
list({
  description: 'x',
  input: z.object({ team: z.string() }),
  item: Item,
  key: 'code',
  fields: ['name'],
  run: () => ({ items: [] }),
});
// @ts-expect-error an effect with a required field and no example
effect({
  description: 'x',
  input: z.object({ name: z.string() }),
  plan: { output: z.object({}), run: () => ({}) },
});
// @ts-expect-error a field of its own beside the global one still needs an example
project.read({
  description: 'x',
  input: z.object({ name: z.string() }),
  output: z.object({}),
  run: () => ({}),
});
// @ts-expect-error a list of a global input with a required field of its own and no example
project.list({
  description: 'x',
  input: z.object({ team: z.string() }),
  item: Item,
  key: 'code',
  fields: ['name'],
  run: () => ({ items: [] }),
});
// @ts-expect-error an effect of a global input with a required field of its own and no example
project.effect({
  description: 'x',
  input: z.object({ name: z.string() }),
  plan: { output: z.object({}), run: () => ({}) },
});
read({
  description: 'x',
  input: z.object({ lang: z.string().default('en'), note: z.string().optional() }),
  output: z.object({}),
  run: () => ({}),
});
list({
  description: 'x',
  input: z.object({ team: z.string().optional() }),
  item: Item,
  key: 'code',
  fields: ['name'],
  run: () => ({ items: [] }),
});
effect({ description: 'x', plan: { output: z.object({}), run: () => ({}) } });
read({
  description: 'x',
  input: z.object({ lang: z.string().default('en') }),
  example: { lang: 'de' },
  output: z.object({}),
  run: () => ({}),
});

list({
  description: 'x',
  item: Item,
  // @ts-expect-error key is no field of the item
  key: 'kode',
  fields: ['name'],
  run: () => ({ items: [] }),
});

// @ts-expect-error a read declares output
read({ description: 'x', run: () => ({ n: 1 }) });
type Equal<Actual, Expected> =
  (<Value>() => Value extends Actual ? 1 : 2) extends <Value>() => Value extends Expected ? 1 : 2
    ? true
    : false;
const assert = <Claim extends true>(claim: Claim) => claim;
const Ticket = z.object({ id: z.string(), state: z.string() });
const show = read({
  description: 'shows one ticket',
  input: z.object({ id: z.string() }),
  example: { id: 'CW-1' },
  output: Ticket,
  run: ({ id }) => ({ id, state: 'open' }),
});
const close = effect({
  description: 'closes a ticket',
  input: z.object({ id: z.string() }),
  example: { id: 'CW-1' },
  replace: false,
  plan: {
    output: z.object({ id: z.string(), state: z.literal('closed') }),
    run: ({ id }) => ({ id, state: 'closed' as const }),
  },
  apply: {
    output: z.object({ ticket: Ticket }),
    run: async ({ id }, { planned }) => ({ ticket: { id, state: planned.state } }),
    verify: ({ id }) => show.step({ id }),
  },
});
const draft = effect({
  description: 'drafts a note',
  plan: { output: z.object({ text: z.string() }), run: () => ({ text: 'x' }) },
});
assert<
  Equal<
    Awaited<ReturnType<typeof close.invoke>>,
    Answer<
      { id: string; state: 'closed' } & Partial<{ ticket: { id: string; state: string } }>,
      LineStep
    >
  >
>(true);
assert<Equal<Awaited<ReturnType<typeof draft.invoke>>, Answer<{ text: string }, LineStep>>>(true);

effect({
  description: 'x',
  // @ts-expect-error plan's run misses the field state of plan.output
  plan: { output: z.object({ id: z.string(), state: z.string() }), run: () => ({ id: 'a' }) },
});
effect({
  description: 'x',
  plan: {
    output: z.object({ id: z.string(), state: z.literal('closed') }),
    // @ts-expect-error plan's run answers open where plan.output takes closed only
    run: () => ({ id: 'a', state: 'open' }),
  },
});
effect({
  description: 'x',
  plan: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
  apply: {
    output: z.object({ ticket: Ticket }),
    // @ts-expect-error apply's run answers a text where apply.output takes a ticket
    run: () => ({ ticket: 'CW-1' }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  plan: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
  // @ts-expect-error apply needs verify
  apply: { output: z.object({ n: z.number() }), run: () => ({ n: 1 }) },
});
effect({
  description: 'x',
  plan: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
  // @ts-expect-error verify stands inside apply
  verify: () => show.step(),
});
effect({
  description: 'x',
  plan: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
  // @ts-expect-error apply needs output
  apply: { run: () => ({ n: 1 }), verify: () => show.step() },
});
effect({
  description: 'x',
  plan: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
  apply: {
    // @ts-expect-error plan declares the field id already
    output: z.object({ id: z.string() }),
    run: () => ({ id: 'b' }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  plan: { output: z.string(), run: () => 'a' },
  apply: {
    // @ts-expect-error plan's output is no object, which apply's fields join
    output: z.object({ n: z.number() }),
    run: () => ({ n: 1 }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  plan: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
  apply: {
    // @ts-expect-error apply's output takes other fields, which could replace plan's
    output: z.looseObject({ n: z.number() }),
    run: () => ({ n: 1 }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  // @ts-expect-error the flat form is gone: plan is { output, run }
  plan: () => ({ id: 'a' }),
});
effect({
  description: 'x',
  // @ts-expect-error plan needs output
  plan: { run: () => ({ id: 'a' }) },
});
effect({
  description: 'x',
  plan: { output: z.looseObject({ id: z.string() }), run: () => ({ id: 'a' }) },
  apply: {
    // @ts-expect-error plan's output takes other fields, which apply's could replace
    output: z.object({ n: z.number() }),
    run: () => ({ n: 1 }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  plan: { output: z.array(z.string()), run: () => ['a'] },
  apply: {
    // @ts-expect-error plan's output is an array, no object whose fields apply's join
    output: z.object({ n: z.number() }),
    run: () => ({ n: 1 }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  plan: { output: z.object({}), run: () => ({}) },
  apply: {
    output: z.object({ id: z.string() }),
    run: () => ({ id: 'a' }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  plan: { output: z.looseObject({ id: z.string() }), run: () => ({ id: 'a', more: 1 }) },
});
effect({
  description: 'x',
  plan: {
    output: z.object({ id: z.string() }).catchall(z.never()),
    run: () => {
      throw new Error('never runs');
    },
  },
  apply: {
    // @ts-expect-error plan declares the field id already, beside a catchall of never too
    output: z.object({ id: z.string() }),
    run: () => {
      throw new Error('never runs');
    },
    verify: () => show.step(),
  },
});
const Planned = z.object({ name: z.string() });
const Piped = z.object({ id: z.string() }).transform(value => value);
const Either = z.union([z.object({ id: z.string() }), z.object({ code: z.string() })]);
effect({
  description: 'x',
  plan: { output: Planned, run: () => ({ name: 'a' }) },
  apply: {
    // @ts-expect-error apply's output is no z.object(), whose fields join plan's
    output: Piped,
    run: () => ({ id: 'a' }),
    verify: () => show.step(),
  },
});
effect({
  description: 'x',
  plan: { output: Planned, run: () => ({ name: 'a' }) },
  apply: {
    // @ts-expect-error apply's output is no z.object(), whose fields join plan's
    output: Either,
    run: () => ({ id: 'a' }),
    verify: () => show.step(),
  },
});
type Reason<ApplyOutputSchema extends z.ZodType> = Exclude<
  keyof ApplySpec<
    z.ZodObject<{}>,
    z.ZodObject<{}>,
    {},
    typeof Planned,
    ApplyOutputSchema
  >['output'],
  keyof ApplyOutputSchema
>;
const noObject = "apply's output is no z.object(), whose fields join plan's";
assert<Equal<Reason<typeof Piped>, typeof noObject>>(true);
assert<Equal<Reason<typeof Either>, typeof noObject>>(true);
assert<Equal<Reason<z.ZodObject>, "apply's output takes other fields, which could replace plan's">>(
  true,
);
const apart = {
  description: 'x',
  plan: { output: z.object({ n: z.number() }), run: () => ({ n: 1 }) },
  apply: { output: z.object({ id: z.string() }), run: () => ({ id: 'a' }) },
};
// @ts-expect-error apply needs verify
effect(apart);

read({
  description: 'x',
  output: Item,
  // @ts-expect-error name is missing from the answer
  run: () => ({ code: 'de' }),
});
const Counted = z.object({
  count: z.string().transform(s => s.length),
  seen: z.boolean().default(false),
});
read({
  description: 'x',
  output: Counted,
  run: () => ({ count: 'abc' }),
  next: result => {
    const count: number = result.count;
    return count > 0 ? [] : [];
  },
});
read({
  description: 'x',
  output: Counted,
  // @ts-expect-error run answers the input form of output, in which count is a string
  run: () => ({ count: 3 }),
});
const sent = effect({
  description: 'x',
  plan: { output: z.object({ planned: z.number() }), run: () => ({ planned: 1 }) },
  apply: {
    output: z.object({ sent: z.number() }),
    run: (_, { planned }) => ({ sent: planned.planned }),
    verify: () => show.step(),
  },
});
export const answered: Promise<{ result: { planned: number; sent?: number } | null }> = sent.invoke(
  {},
);
read({ description: 'x', output: z.object({}), run: () => ({}) });
read({ description: 'x', output: z.object({}), run: async () => ({}) });
read({
  description: 'x',
  output: z.looseObject({ name: z.string() }),
  run: () => ({ name: 'a', more: 1 }),
});
read({ description: 'x', output: z.record(z.string(), z.number()), run: () => ({ a: 1 }) });
project.read({
  description: 'x',
  output: z.object({}),
  run: (_, { refuse }) => refuse(noProject.at('project', 'The call names no project')),
});
// @ts-expect-error an object without fields is no number
read({ description: 'x', output: z.object({}), run: () => 5 });
// @ts-expect-error an object without fields takes no field
read({ description: 'x', output: z.object({}), run: () => ({ a: 1 }) });
const surplus = { text: 'x' };
// @ts-expect-error an object without fields takes no field of a variable either
read({ description: 'x', output: z.object({}), run: () => surplus });
// @ts-expect-error an object that takes other fields is no number
read({ description: 'x', output: z.looseObject({ name: z.string() }), run: () => 5 });
// @ts-expect-error an object that takes other fields still needs its own
read({ description: 'x', output: z.looseObject({ name: z.string() }), run: () => ({ more: 1 }) });
// @ts-expect-error a record of numbers holds no text
read({ description: 'x', output: z.record(z.string(), z.number()), run: () => ({ a: 'x' }) });
// @ts-expect-error plan's run answers what plan.output declares
effect({ description: 'x', plan: { output: z.object({}), run: () => 'done' } });
effect({
  description: 'x',
  plan: { output: z.object({ n: z.number() }), run: () => ({ n: 1 }) },
  apply: {
    output: z.object({}),
    // @ts-expect-error apply's run answers what apply.output declares
    run: () => 5,
    verify: () => show.step(),
  },
});
