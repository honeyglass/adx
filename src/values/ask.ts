/**
 * What the source of a field answers for the input of a call.
 *
 * Asked, asked: the answer, by its kind, and the one place where adx runs a source.
 * raisedBy: the field whose source raised an issue, so its own list is not named for it.
 *
 * A source gets the `refuse` of every handler and may return `refuse(...issues)` for what keeps
 * it from listing (decision 101). adx throws that refusal, as it does one the source throws, so
 * the call is refused with its issues, of the kind of the first one.
 *
 * A source runs when a call lists a field and when its values are checked, and also while a
 * refusal is answered: for a value a step carries, and for a field a list needs first. There
 * every remote is blocked (decision 79): the tool blocks them around the answer of a refusal, and
 * missing.ts around the source of a field a list needs first.
 *
 * An answer that is neither a list of choices nor needs(), and a needs() of a field the source
 * got, are bugs of the tool: adx refuses them as DECLARATION, never lets the call through.
 *
 * @example const answer = await asked('lang', command.sourceOf('lang'), known.checked);
 */
import { $try } from '@honeyglass/utils/ts';
import { declaration, Refused, refuse, refusedWith, UNKNOWN_STATE } from '../core/index.ts';
import type { AnyList, Choice, Declared, Issue } from '../core/index.ts';
import { takerOf } from './fresh.ts';
import { neededOf } from './needs.ts';
import { refOf } from './ref.ts';

export type Asked =
  | { kind: 'choices'; choices: readonly Choice[] }
  | { kind: 'needs'; fields: readonly string[] }
  | { kind: 'taken'; names: readonly string[] }
  | { kind: 'list'; list: AnyList }
  | { kind: 'none' };

/**
 * @param field - the field whose source it is, for the message of a bug
 * @param source - the source of the field, if it has one
 * @param input - the input of the call as far as it passed the schema and its lists
 * @returns the choices, the fields it needs first, the names taken, or the list of its keys
 * @throws a bug refusal, DECLARATION, for an answer of no kind, or a needs() of a field it got
 */
export async function asked(
  field: string,
  source: Declared | undefined,
  input: Readonly<Record<string, unknown>>,
): Promise<Asked> {
  if (source === undefined) return { kind: 'none' };
  const ref = refOf(source);
  if (ref !== undefined) return { kind: 'list', list: ref.list };
  const taker = takerOf(source);
  if (taker !== undefined) return { kind: 'taken', names: await taker.taken(input) };
  if (typeof source !== 'function') return { kind: 'none' };
  const { data: answer, error } = await $try(async (): Promise<unknown> =>
    source(input, { refuse }),
  );
  if (error !== null) throw error instanceof Refused ? raisedAt(field, error) : error;
  if (answer instanceof Refused) throw raisedAt(field, answer);
  if (Array.isArray(answer) && answer.every(isChoice)) return { kind: 'choices', choices: answer };
  const fields = typeof answer === 'object' && answer !== null ? neededOf(answer) : undefined;
  if (fields === undefined)
    throw broken(`the source of ${field} answered no choices and no needs()`);
  const got = fields.filter(name => Object.hasOwn(input, name) && input[name] !== undefined);
  if (got.length > 0) throw broken(`the source of ${field} needs ${got.join(', ')}, which it got`);
  return { kind: 'needs', fields };
}

const isChoice = (value: unknown): value is Choice =>
  typeof value === 'object' &&
  value !== null &&
  'value' in value &&
  typeof value.value === 'string';

// A source may run while a refusal after a send is answered, so what the call left is unknown.
const broken = (message: string) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

/** The field whose source raised each issue of a refusal of a source. */
const raised = new WeakMap<Issue, string>();

// A source refuses by returning `refuse(...)`, or by throwing a refusal of adx; either is the
// refusal of the call, and its issues remember the field whose source raised them.
function raisedAt(field: string, refused: Refused) {
  for (const issue of refused.issues) raised.set(issue, field);
  return refused;
}

/**
 * @param issue - an issue of a refusal
 * @returns the field whose source raised it, or undefined for an issue no source raised
 */
export const raisedBy = (issue: Issue) => raised.get(issue);
