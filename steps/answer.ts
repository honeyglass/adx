/**
 * A step resolved for the call that answers it: what it names, what it gives and what it still
 * needs.
 *
 * Context, stepAnswer: the call that answers a step, and the step resolved for that call.
 *
 * A step for the person, a step to a call of adx's own, and adx's own steps to `schema` and to
 * the fields need no more of the call: #core resolves them, as staticStepAnswer, and refuses a
 * value no maker of a step made. A step to a command, and a step to `schema` by a name an author
 * gives, are resolved here, where the call is known. Each way writes the resolved step in its own
 * form.
 *
 * @example await stepAnswer(greet.step(), { tool: 'hello', place: 'hello add', input, global: [], directories: [], knowsSchema });
 */
import {
  callText,
  declaration,
  partsOfStep,
  staticStepAnswer,
  refusedWith,
  schemaNameOf,
  UNKNOWN_STATE,
} from '#core';
import type { ResolvedStep, Step, StepParts, TargetField } from '#core';

/**
 * `tool` names the tool that answers; `place` the call the step stands in, such as `hello add`;
 * `input` is the input of the call as its caller gave it; `global` names the global fields its
 * command takes, as `schema` shows them; `directories` holds each root the call moved, by its
 * option, so a named command lands there too; `knowsSchema` says whether the tool's `schema`
 * shows a name.
 */
export type Context = {
  tool: string;
  place: string;
  input: Readonly<Record<string, unknown>>;
  global: readonly string[];
  directories: readonly { option: string; directory: string }[];
  knowsSchema: (name: string) => boolean;
};

/**
 * The step resolved for the call that answers it.
 *
 * A step to a command carries the fields it gives, the global fields that the call and the command
 * both take, and the fields it carries as far as the command would take the call's values
 * together. A field the call has as its own passed no check of the global field of that name, so
 * it reaches a global field of the command only as a carried one. The global fields stand first,
 * then the command's own in the order of its schema. The step carries each directory the call
 * moved, and a listed field with no value, so the call lists its values, beside the options of adx
 * it gives. `requires` names each required field the step leaves open, and each the step names,
 * but never a listed one.
 *
 * A step to `schema` by a name an author gives names a schema or a command the tool's `schema`
 * knows; a step made in a function, such as in `next`, is checked here, where the call resolves
 * it. adx's own steps to `schema` name the command they belong to, or nothing, and need no check.
 *
 * @param step - a step a command, an issue, an after or the tool named
 * @param context - the call that answers it
 * @returns the step as the answer holds it; a step from step() names no command
 * @throws a bug refusal, DECLARATION, for a step to a command that no tool lists, to a name
 * `schema` does not know, or for a value no maker of a step made
 */
export async function stepAnswer(step: Step, context: Context): Promise<ResolvedStep> {
  const parts = partsOfStep(step);
  if (parts !== undefined) return commandAnswer(parts, context);
  const name = schemaNameOf(step);
  if (name !== undefined) {
    if (name !== '' && context.knowsSchema(name) === false) {
      const message = `a step names ${context.tool} schema ${name}, and schema knows no ${name}`;
      throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
    }
    return { kind: 'schema', description: step.description, name };
  }
  return staticStepAnswer(step, context.place);
}

async function commandAnswer(parts: StepParts, context: Context): Promise<ResolvedStep> {
  const { target } = parts;
  if (target.call === undefined) {
    const message = `a step names ${callText(target)}, and no tool lists it`;
    throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
  }
  const all = target.fields();
  const fields = [
    ...all.filter(field => field.global),
    ...all.filter(field => field.global === false),
  ];
  const values = await valuesOf(parts, fields, context);
  const listed = fields.find(field => field.field === parts.listed);
  const requires = fields
    .filter(field => field.required || parts.required.includes(field.field))
    .filter(field => values.has(field.field) === false && field !== listed)
    .map(field => field.field);
  return {
    kind: 'command',
    description: parts.description,
    call: target.call,
    given: fields
      .filter(field => values.has(field.field))
      .map(field => ({ field, value: values.get(field.field) })),
    directories: context.directories,
    ...(listed === undefined ? {} : { listed }),
    options: parts.options,
    requires,
  };
}

// The step's own value wins. A value a derived step takes from the call, and a global field of
// the call, reach a global field only when the call takes it too: a field the call has as its own
// passed no check of the global field of that name. The carried ones come only as far as the
// command would take them together in a real call, beside the step's own and global values and
// with the field it lists; the others stay out. A listed field stands alone, so the call lists
// its values: it takes no value.
async function valuesOf(parts: StepParts, fields: readonly TargetField[], context: Context) {
  const values = new Map<string, unknown>();
  const carried: Record<string, unknown> = {};
  for (const { field, global } of fields) {
    if (field === parts.listed) continue;
    const own = valueIn(parts.given, field);
    const derived = valueIn(parts.fromCall, field);
    const called = valueIn(context.input, field);
    const shared = global && context.global.includes(field);
    const allowed = derived !== undefined && (global === false || shared);
    if (own !== undefined) values.set(field, own);
    else if (allowed) values.set(field, derived);
    else if (called !== undefined && shared) values.set(field, called);
    else if (called !== undefined && parts.carried.includes(field)) carried[field] = called;
  }
  if (Object.keys(carried).length === 0) return values;
  const beside = Object.fromEntries(values);
  const taken = await parts.target.accepts(carried, beside, parts.listed);
  for (const [field, value] of Object.entries(taken)) values.set(field, value);
  return values;
}

const valueIn = (record: Readonly<Record<string, unknown>>, field: string) =>
  Object.hasOwn(record, field) ? record[field] : undefined;
