import {
  callText,
  declaration,
  isStep,
  partsOfStep,
  staticStepAnswer,
  refusedWith,
  schemaNameOf,
  UNKNOWN_STATE,
  unmadeStepIssue,
} from '#core';
import type { ResolvedStep, StepParts, TargetField } from '#core';

export type Context = {
  tool: string;
  place: string;
  input: Readonly<Record<string, unknown>>;
  global: readonly string[];
  directories: readonly { option: string; directory: string }[];
  knowsSchema: (name: string) => boolean;
};

export async function stepAnswer(step: unknown, context: Context): Promise<ResolvedStep> {
  if (isStep(step) === false) throw refusedWith([unmadeStepIssue(context.place)], UNKNOWN_STATE);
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
