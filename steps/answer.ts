/**
 * A step as the answer writes it: what it does, its command line, and the fields it still needs.
 *
 * NextStep, Context, stepAnswer: the step in the answer, the call that answers it, and the step
 * written out for that call.
 *
 * A command written by hand goes out only when the test kit's reader reads it as one plain call of
 * the tool, so a value pasted into it never runs as a second command; one with a character that
 * does not show goes out written again from its words, as adx writes a line.
 *
 * @example await stepAnswer(greet.step(), { tool: 'hello', input, global: [], directories: [], knowsSchema });
 */
import {
  declaration,
  isDecimal,
  partsOfStep,
  quoted,
  refusedWith,
  shows,
  UNKNOWN_STATE,
  wordsOf as plainCallOf,
} from '#core';
import type { Step, StepParts, TargetField } from '#core';
import { lineOf, optionWords } from './line.ts';
import { schemaNameOf } from './schema.ts';

export type NextStep = { description: string; command?: string; requires?: string[] };

/**
 * `tool` names the tool that answers; `input` is the input of the call as its caller gave it;
 * `global` names the global fields its command takes, as `schema` shows them; `directories` holds
 * each root the call moved, by its option, so a named command lands there too; `knowsSchema` says
 * whether the tool's `schema` shows a name.
 */
export type Context = {
  tool: string;
  input: Readonly<Record<string, unknown>>;
  global: readonly string[];
  directories: readonly { option: string; directory: string }[];
  knowsSchema: (name: string) => boolean;
};

/**
 * The step written out for the call that answers it.
 *
 * A step to a command carries the fields it gives, the global fields that the call and the command
 * both take, and the fields it carries as far as the command would take the call's values
 * together. A field the call has as its own passed no check of the global field of that name, so
 * it reaches a global field of the command only as a carried one. The global fields stand first,
 * then the command's own in the order of its schema, then what only --input takes, then each
 * directory the call moved, since a variable set for one shell call does not reach the next; a
 * listed field comes after them, alone, with no value, so the call lists its values, and the
 * options of adx come last. `requires` names each required field the line leaves open, and each
 * the step names, but never a listed one.
 *
 * A step to `schema` names a schema or a command the tool's `schema` knows; a step made in a
 * function, such as in `next`, is checked here, where the answer writes it out.
 *
 * @param step - a step a command, a hint or the tool named
 * @param context - the call that answers it
 * @returns the step as the answer writes it; a step from step() has no command
 * @throws a bug refusal, DECLARATION, for a step to a command that no tool lists, to a name
 * `schema` does not know, or with a command by hand that is no plain call of the tool
 */
export async function stepAnswer(step: Step, context: Context): Promise<NextStep> {
  const parts = partsOfStep(step);
  if (parts !== undefined) return commandAnswer(parts, context);
  const name = schemaNameOf(step);
  if (name !== undefined) {
    if (name !== '' && context.knowsSchema(name) === false) {
      const message = `a step names ${context.tool} schema ${name}, and schema knows no ${name}`;
      throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
    }
    const words = name === '' ? [] : name.split(' ');
    return { description: step.description, command: lineOf([context.tool, 'schema', ...words]) };
  }
  if (step.command === undefined) return { description: step.description };
  const words = plainCallOf(step.command);
  if (words?.[0] !== context.tool) {
    const message = `a step names the command ${quoted(step.command)}, which is no plain call of ${context.tool}`;
    throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
  }
  // A line with a character that does not show is written again, each such one as its bytes.
  return {
    description: step.description,
    command: shows(step.command) ? step.command : lineOf(words),
  };
}

async function commandAnswer(parts: StepParts, context: Context): Promise<NextStep> {
  const { target } = parts;
  if (target.call === undefined) {
    const message = `a step names the command that ${target.description}, and no tool lists it`;
    throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
  }
  const all = target.fields();
  const fields = [
    ...all.filter(field => field.global),
    ...all.filter(field => field.global === false),
  ];
  const values = await valuesOf(parts, fields, context);
  const listed = fields.find(field => field.field === parts.listed);
  const words = [
    ...target.call,
    ...optionsOf(fields, values),
    ...context.directories.flatMap(({ option, directory }) => optionWords(option, directory)),
    ...(listed?.option === undefined ? [] : [`--${listed.option}`]),
    ...parts.options.flatMap(({ option, value }) =>
      value === undefined ? [`--${option}`] : optionWords(option, value),
    ),
  ];
  const requires = fields
    .filter(field => field.required || parts.required.includes(field.field))
    .filter(field => values.has(field.field) === false && field !== listed)
    .map(field => field.field);
  return {
    description: parts.description,
    command: lineOf(words),
    ...(requires.length > 0 ? { requires } : {}),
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

// A value no option can write, such as false or an object, goes into one --input after them.
function optionsOf(fields: readonly TargetField[], values: ReadonlyMap<string, unknown>) {
  const given = fields
    .filter(field => values.has(field.field))
    .map(field => ({
      field: field.field,
      value: values.get(field.field),
      words: wordsOf(field, values.get(field.field)),
    }));
  const options = given.flatMap(({ words }) => words ?? []);
  const rest = given.filter(({ words }) => words === undefined);
  if (rest.length === 0) return options;
  const json = Object.fromEntries(rest.map(({ field, value }) => [field, value]));
  return [...options, '--input', JSON.stringify(json)];
}

// A boolean is true or absent; an array field takes its option once per string or number.
function wordsOf(field: TargetField, value: unknown) {
  const option = field.option;
  if (option === undefined) return undefined;
  if (field.type === 'boolean') return value === true ? [`--${option}`] : undefined;
  if (field.repeats && Array.isArray(value) && value.length > 0 && value.every(isWord)) {
    return value.flatMap(item => optionWords(option, `${item}`));
  }
  return isWord(value) ? optionWords(option, `${value}`) : undefined;
}

// A number argv would not read as one, such as 1e21, goes into --input, which keeps it a number.
const isWord = (value: unknown): value is string | number =>
  typeof value === 'string' || (typeof value === 'number' && isDecimal(`${value}`));
