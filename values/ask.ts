/**
 * What the source of a field answers for the input of a call.
 *
 * Asked, asked: the answer, by its kind, and the one place where adx runs a source.
 *
 * A source gets the `refuse` of every handler and may return `refuse(...issues)` for what keeps
 * it from listing. adx throws that refusal, as it does one the source throws, so the call is
 * refused with its issues, with the action of its author. Each issue of it is a copy marked with
 * the field, so the call that lists the field is not named for it.
 *
 * A source runs when a call lists a field and when its values are checked, and also while a
 * refusal is answered: for a value a step carries, and for a field a list needs first. There
 * every remote is blocked, so a refusal never sends a request: the tool blocks them around the
 * answer of a refusal, and missing.ts around the source of a field a list needs first.
 *
 * @example const answer = await asked(command, 'lang', known.checked);
 */
import { $try, readRefusal } from '@honeyglass/utils/ts';
import {
  callText,
  declaration,
  raisedFrom,
  Refused,
  refuse,
  refusedWith,
  UNKNOWN_STATE,
} from '#core';
import type { AnyList, PossibleValue, Sourced } from '#core';
import { existingOf } from './existing.ts';
import { isGiven, requiresOf } from './requires.ts';
import { refOf } from './ref.ts';

export type Asked =
  | { kind: 'values'; values: readonly PossibleValue[] }
  | { kind: 'requires'; fields: readonly string[] }
  | { kind: 'existing'; names: readonly string[] }
  | { kind: 'list'; list: AnyList }
  | { kind: 'none' };

/**
 * The one place where adx runs a source.
 *
 * An answer that is neither a list of possible values nor requires(), a requires() that names a
 * field the command does not take, and a requires() of a field the source got, are bugs of the
 * tool: adx refuses them as DECLARATION, never lets the call through. The fields the command
 * takes, its own and the global ones it uses, are the allow-list of requires(): a tool without
 * types may name any text, such as '' or a typo.
 *
 * @param command - the command of the call, whose source of the field runs
 * @param field - the field whose source it is
 * @param input - the input of the call as far as it passed the schema and its lists
 * @returns the possible values, the fields it needs first, the existing names, or the list of its keys
 * @throws a bug refusal, DECLARATION, for an answer of no kind, a requires() of a field the command
 * does not take, or of a field it got
 */
export async function asked(
  command: Sourced,
  field: string,
  input: Readonly<Record<string, unknown>>,
): Promise<Asked> {
  const source = command.sourceOf(field);
  if (source === undefined) return { kind: 'none' };
  const ref = refOf(source);
  if (ref !== undefined) return { kind: 'list', list: ref.list };
  const existing = existingOf(source);
  if (existing !== undefined) return { kind: 'existing', names: await existing.source(input) };
  if (typeof source !== 'function') return { kind: 'none' };
  const { data: answer, error } = await $try(async (): Promise<unknown> =>
    source(input, { refuse }),
  );
  if (error !== null) throw error instanceof Refused ? raisedAt(field, error) : error;
  if (answer instanceof Refused) throw raisedAt(field, answer);
  if (Array.isArray(answer) && answer.every(isPossibleValue))
    return { kind: 'values', values: answer };
  const fields = typeof answer === 'object' && answer !== null ? requiresOf(answer) : undefined;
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

const isPossibleValue = (value: unknown): value is PossibleValue =>
  typeof value === 'object' &&
  value !== null &&
  'value' in value &&
  typeof value.value === 'string';

// A source may run while a refusal after a send is answered, so what the call left is unknown.
const broken = (message: string) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

// A source refuses by returning `refuse(...)`, or by throwing a refusal of adx; either is the
// refusal of the call, with the same kind, state and cause. Its issues are copies made for it,
// so the mark belongs to this refusal and to no issue object the author raises elsewhere.
// Every Refused carries the text of its refusal; one that does not is kept as it came.
function raisedAt(field: string, refused: Refused) {
  const r = readRefusal(refused.message);
  if (r === undefined) return refused;
  const issues = refused.issues.map(issue => raisedFrom(issue, field));
  return new Refused({ ...r, kind: refused.kind, cause: refused.cause }, issues);
}
