/**
 * What must and must not compile with the built read, list, effect, global and tool.
 *
 * The typecheck reads this file, and nothing runs it. proto/global.types.ts and proto/hello2.types.ts
 * hold the same cases.
 *
 * @example pnpm run typecheck
 */
import { z } from 'zod';
import { code, effect, global, list, read, tool } from '@honeyglass/adx';

const project = global({
  input: z.object({ project: z.string() }),
  example: { project: 'checkout-web' },
});
const noProject = code('NO_PROJECT', 'fix', 'Pass --project');
// @ts-expect-error none is the action of a success, no code has it
code('NOTHING', 'none', 'Do nothing');
const Item = z.object({ code: z.string(), name: z.string() });

// The global field is typed into the handler of every kind.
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
  output: z.object({ project: z.string() }),
  plan: ({ project }) => ({ project }),
});

// `global: false`: the command takes no global field.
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
// A field of its own may have the name of a global field: its step and invoke take that field.
const renumber = project.read({
  description: 'x',
  global: false,
  input: z.object({ project: z.number() }),
  output: z.object({ next: z.number() }),
  run: ({ project }) => ({ next: project + 1 }),
});
renumber.step({ project: 7 });
void renumber.invoke({ project: 7 });
// @ts-expect-error the own project is a number, not the global string
renumber.step({ project: 'checkout-web' });
// @ts-expect-error invoke takes the own project, a number, not the global string
void renumber.invoke({ project: 'checkout-web' });

// `{ project: 'optional' }`: run sees string | undefined.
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

// The tool takes the same global, and its table takes only commands built for it.
tool({ name: 't', version: '1', description: 'x', global: project, commands: { labels, whoami } });
const version = read({
  description: 'x',
  output: z.object({ version: z.string() }),
  run: () => ({ version: '1' }),
});
// @ts-expect-error a command built without the global cannot stand in a tool with one
tool({ name: 't', version: '1', description: 'x', global: project, commands: { version } });
// @ts-expect-error a command built for a global needs a tool with that global
tool({ name: 't', version: '1', description: 'x', commands: { labels } });
// @ts-expect-error a tool lists its commands
tool({ name: 't', version: '1', description: 'x' });

// A field named like an option adx gives the command does not compile.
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
  output: Item,
  run: () => ({ code: 'de', name: 'German' }),
});
effect({
  description: 'x',
  // @ts-expect-error every effect has --dry-run from adx
  input: z.object({ dryRun: z.boolean() }),
  output: z.object({}),
  plan: () => ({}),
});
read({
  description: 'x',
  // @ts-expect-error every command has --help from adx
  input: z.object({ help: z.string() }),
  output: z.object({ help: z.string() }),
  run: ({ help }) => ({ help }),
});
global({
  // @ts-expect-error a global field reaches every list, which has --cursor from adx
  input: z.object({ cursor: z.string() }),
  example: { cursor: 'a' },
});
// adx gives no command --page, so a global field may take the name.
global({
  input: z.object({ page: z.number() }),
  example: { page: 1 },
});
// An effect has no --cursor, and no command has --version.
effect({
  description: 'x',
  input: z.object({ cursor: z.string(), version: z.string() }),
  output: z.object({ cursor: z.string(), version: z.string() }),
  plan: ({ cursor, version }) => ({ cursor, version }),
});

// A list's key and fields name fields of its item.
list({
  description: 'x',
  item: Item,
  // @ts-expect-error key is no field of the item
  key: 'kode',
  fields: ['name'],
  run: () => ({ items: [] }),
});

// A command declares the schema of its answer, and an effect declares `apply` and `applied` together.
// @ts-expect-error a read declares output
read({ description: 'x', run: () => ({ n: 1 }) });
// @ts-expect-error an effect declares output
effect({ description: 'x', plan: () => ({ n: 1 }) });
// @ts-expect-error an effect with apply declares applied
effect({
  description: 'x',
  output: z.object({ n: z.number() }),
  plan: () => ({ n: 1 }),
  apply: () => ({ id: 'a' }),
});
// @ts-expect-error an effect with applied has apply
effect({
  description: 'x',
  output: z.object({ n: z.number() }),
  applied: z.object({ id: z.string() }),
  plan: () => ({ n: 1 }),
});
// A spec built apart keeps the rule: the literal is gone, the pairing is not.
const apart = {
  description: 'x',
  output: z.object({ n: z.number() }),
  plan: () => ({ n: 1 }),
  apply: () => ({ id: 'a' }),
};
// @ts-expect-error an effect with apply declares applied
effect(apart);

// run answers what output declares, and the real run of an effect adds apply.
read({
  description: 'x',
  output: Item,
  // @ts-expect-error name is missing from the answer
  run: () => ({ code: 'de' }),
});
// The answer leaves as output parsed it: run answers its input form, next reads its output form.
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
  output: z.object({ planned: z.number() }),
  applied: z.object({ sent: z.number() }),
  plan: () => ({ planned: 1 }),
  apply: (_, { planned }) => ({ sent: planned.planned }),
});
export const answered: Promise<{ result: { planned: number; sent?: number } | null }> = sent.invoke(
  {},
);
// A handler answers what its schema takes, also where the schema names no field or takes other fields.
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
// @ts-expect-error a plan answers what output declares
effect({ description: 'x', output: z.object({}), plan: () => 'done' });
effect({
  description: 'x',
  output: z.object({ n: z.number() }),
  applied: z.object({}),
  plan: () => ({ n: 1 }),
  // @ts-expect-error apply answers what applied declares
  apply: () => 5,
});
