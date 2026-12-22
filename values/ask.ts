/**
 * What the source of a field answers for the input of a call.
 *
 * Asked, asked: the answer, by its kind, and the one place where adx runs a source.
 * Asker: how a reader asks a source: asked(), or a function that answers its refusal.
 *
 * A source gets the `refuse` of every handler and may return `refuse(...issues)` for what keeps
 * it from listing. adx throws that refusal, as it does one the source throws, so the call is
 * refused with its issues, with the action of its author. Each issue of it is a copy marked with
 * the field, so the call that lists the field is not named for it.
 *
 * A source runs when a call lists a field, when its values are checked and when a step after a
 * success carries one, and also while a refusal is answered: for a value a step carries, and for
 * a field a list needs first. There every remote is blocked, so a refusal never sends a request:
 * the tool blocks them around the answer of a refusal, and missing.ts around the source of a
 * field a list needs first.
 *
 * @example const answer = await asked(command, 'lang', known.checked);
 */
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
  /** `afterHold`: a source of the author answered them after a request of the call was held back. */
  | { kind: 'values'; values: readonly PossibleValue[]; afterHold: boolean }
  | { kind: 'requires'; fields: readonly string[] }
  | { kind: 'existing'; names: readonly string[] }
  | { kind: 'list'; list: AnyList }
  | { kind: 'none' };

/**
 * `refused` for a source that refuses by itself, `held` for one adx cannot ask, since a request of
 * the call was held back. asked() itself is one: it answers neither, and throws both.
 */
export type Asker = (
  ...question: Parameters<typeof asked>
) => Promise<Asked | { kind: 'refused' } | { kind: 'held' }>;

/**
 * The one place where adx runs a source.
 *
 * An answer that is no list, no requires() and no refuse(), one of an existing() that is no list, a
 * list with a value or an existing name of another shape, a requires() that names a field the
 * command does not take, and a requires() of a field the source got, are bugs of the tool: adx
 * refuses them as DECLARATION, never lets the call through. The refusal a refuse() answers is
 * thrown with the issues its author gave. The fields the command takes, its own and the global
 * ones it uses, are the allow-list of requires(): a tool without types may name any text, such as
 * '' or a typo.
 *
 * While a refusal is answered, and once a request of the call was held back, a source that runs
 * counts only for a requires(), which names fields and no values. Any other answer and any error
 * of it is dropped, also where it sent no request: it may have caught the hold, have called a
 * command that was held back, or share the request of another source, and answer a list no server
 * gave. The values of an enum without a source in `values` are read from the schema, with no code
 * of the author, so they count at any time.
 *
 * In a live call each answer and each error counts as it came, also after a command the source
 * called was held back; `afterHold` marks such values, since the refusal of that call names none.
 *
 * @param command - the command of the call, whose source of the field runs
 * @param field - the field whose source it is
 * @param input - the input of the call as far as it passed the schema and its lists
 * @returns the possible values, the fields it needs first, the existing names, or the list of its keys
 * @throws a bug refusal, DECLARATION, for an answer of no kind, a list with a value or an existing
 * name of another shape, an existing() that answers no list, a requires() of a field the command
 * does not take, or of a field it got; the refusal or the error of the source; and, in place of
 * both, the refusal of a request held back, while a refusal is answered and once the call held one
 * back
 */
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
