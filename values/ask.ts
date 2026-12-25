import { $try, readRefusal } from '@honeyglass/utils/ts';
import {
  callText,
  declaration,
  hasHeld,
  raisedFrom,
  Refused,
  refuse,
  refusedWith,
  throwIfHeld,
  UNKNOWN_STATE,
} from '#core';
import type { AnyList, Failure, PossibleValue, Sourced } from '#core';
import { existingNames, possibleValues } from './ask.schema.ts';
import { existingOf } from './existing.ts';
import { isGiven, requiresOf } from './requires.ts';
import { refOf } from './ref.ts';

export type Asked =
  | { kind: 'values'; values: readonly PossibleValue[]; afterHold: boolean }
  | { kind: 'requires'; fields: readonly string[] }
  | { kind: 'existing'; names: readonly string[] }
  | { kind: 'list'; list: AnyList }
  | { kind: 'none' };

export type Asker = (
  ...question: Parameters<typeof asked>
) => Promise<Asked | { kind: 'refused' } | { kind: 'held' }>;

export async function asked(
  command: Sourced,
  field: string,
  input: Readonly<Record<string, unknown>>,
): Promise<Asked> {
  const values = command.enumValuesOf(field);
  if (values !== undefined) return { kind: 'values', values, afterHold: false };
  const source = command.sourceOf(field);
  if (source === undefined) return { kind: 'none' };
  const ref = refOf(source);
  if (ref !== undefined) return { kind: 'list', list: ref.list };
  const existing = existingOf(source);
  if (existing !== undefined) {
    const { data: names, error } = await $try(async (): Promise<unknown> => existing.source(input));
    throwIfHeld();
    if (error !== null) throw error;
    return { kind: 'existing', names: namesIn(field, names) };
  }
  if (typeof source !== 'function') return { kind: 'none' };
  const { data: answer, error } = await $try(async (): Promise<unknown> =>
    source(input, { refuse }),
  );
  const fields = typeof answer === 'object' && answer !== null ? requiresOf(answer) : undefined;
  if (fields === undefined) throwIfHeld();
  if (error !== null) throw error instanceof Refused ? raisedAt(field, error) : error;
  if (answer instanceof Refused) throw raisedAt(field, answer);
  if (Array.isArray(answer))
    return { kind: 'values', values: valuesIn(field, answer), afterHold: hasHeld() };
  if (fields === undefined)
    throw broken(`the source of ${field} answered no possible values and no requires()`);
  const taken = new Set(command.fields().map(one => one.field));
  const foreign = fields.filter(name => taken.has(name) === false);
  if (foreign.length > 0) {
    const names = foreign.map(name => JSON.stringify(name)).join(', ');
    throw broken(
      `the source of ${field} requires ${names}, which ${callText(command)} does not take`,
    );
  }
  const got = fields.filter(name => isGiven(input, name));
  if (got.length > 0) throw broken(`the source of ${field} needs ${got.join(', ')}, which it got`);
  return { kind: 'requires', fields };
}

function valuesIn(field: string, answer: readonly unknown[]) {
  const listed = possibleValues(answer);
  if ('values' in listed) return listed.values;
  throw misshapen(field, 'a possible value', listed.failure);
}

function namesIn(field: string, answer: unknown) {
  if (Array.isArray(answer) === false)
    throw broken(`the source of ${field} answered no existing names`);
  const listed = existingNames(answer);
  if ('names' in listed) return listed.names;
  throw misshapen(field, 'an existing name', listed.failure);
}

const misshapen = (field: string, entry: string, { below, message }: Failure) =>
  broken(
    `the source of ${field} answered ${entry} of another shape, at ${below.join('.')}: ${message}`,
  );

const broken = (message: string) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

function raisedAt(field: string, refused: Refused) {
  const r = readRefusal(refused.message);
  if (r === undefined) return refused;
  const issues = refused.issues.map(issue => raisedFrom(issue, field));
  return new Refused({ ...r, kind: refused.kind, cause: refused.cause }, issues);
}
