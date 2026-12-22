/**
 * Where the values of a field come from, and the port through which a command asks its sources.
 *
 * Source, Requirement, Existing, ListRef: the types of a source.
 * requirementBrand, existingBrand, refBrand: their brands, real symbols, so values/ makes branded values.
 * Declared: any source as adx calls it, whatever input its command types.
 * Sourced, Known, Listed, Sources: a command as its sources see it, the input it knows, the
 * answer of an option alone, and the port that values/ fills and the tool hands each command.
 *
 * The brands are values, not `declare const`, since a class of values/ names them as its keys.
 * The command asks through the port because a feature imports no other feature: the tool, which
 * puts the features together, gives the port to every command it lists.
 *
 * @example const listed = await place.sources.listed(runner, 'lang', { given, checked });
 */
import type { PossibleValue } from './answer.schema.ts';
import type { Issue } from './issue.ts';
import type { Refused } from './refused.ts';
import type { Step, Target } from './step.ts';
import type { Maybe } from './types.ts';

export const requirementBrand: unique symbol = Symbol('requirement');
export const existingBrand: unique symbol = Symbol('existing');
export const refBrand: unique symbol = Symbol('ref');

export interface Requirement<Field extends string> {
  readonly [requirementBrand]: Field;
}
export type Source<Fields> = (
  input: Partial<Fields>,
  ctx: {
    refuse: <At extends keyof Fields & string>(
      ...issues: [Issue<At>, ...Issue<At>[]]
    ) => Refused<At>;
  },
) => Maybe<PossibleValue[] | Requirement<keyof Fields & string> | Refused<keyof Fields & string>>;
export interface Existing<Fields> {
  readonly [existingBrand]: (input: Partial<Fields>) => Maybe<string[]>;
}
export interface ListRef {
  readonly [refBrand]: 'key' | 'detail';
}
/**
 * A source written as a method's type, whose parameter TypeScript compares both ways, so every
 * typed source of `values` fits it, and adx calls it with the input of any command.
 */
type Asking = {
  ask(
    input: Readonly<Record<string, unknown>>,
    ctx: { refuse: <At extends string>(...issues: [Issue<At>, ...Issue<At>[]]) => Refused<At> },
  ): Maybe<PossibleValue[] | Requirement<string> | Refused>;
}['ask'];

/** A value of `values`, or an enum's fixed list as a source. */
export type Declared = Asking | Existing<never> | ListRef;

export interface Sourced extends Target {
  /** The source of the field: in `values`, in `values` of the global input, or its enum. */
  sourceOf(field: string): Declared | undefined;
  /** The values of an enum field; undefined for another, and for one with a source in `values`. */
  enumValuesOf(field: string): readonly PossibleValue[] | undefined;
}

export type Known = {
  /** The input as the caller gave it, which a command adx derives carries. */
  given: Readonly<Record<string, unknown>>;
  /** The input as far as it passed the schema, which a source gets. */
  checked: Readonly<Record<string, unknown>>;
};

/** What an option alone answers: the values, the existing names, or why it cannot list them. */
export type Listed =
  | { values: readonly PossibleValue[] }
  | { existing: readonly string[] }
  | { issues: readonly [Issue, ...Issue[]] };

export interface Sources {
  /** The answer of the field's option given without a value (rule 13). */
  listed(command: Sourced, field: string, known: Known): Promise<Listed>;
  /** One issue per value outside its list, and per field a list needs first. */
  outside(command: Sourced, known: Known): Promise<Issue[]>;
  /**
   * The carried values, each past its schema, that the sources take together as one call,
   * beside the other fields of that call and with the field it lists.
   */
  accepts(
    command: Sourced,
    carried: Known,
    beside: Known,
    listed: string | undefined,
  ): Promise<Record<string, unknown>>;
  /**
   * The step that lists the values of the field an issue stands at, carrying the call: for an
   * issue at the field itself, or at one item of a field that holds a list; undefined for a
   * deeper part, a field without a source, and an issue the source of that field raised.
   */
  listStep(command: Sourced, issue: Issue, given: Known['given']): Step | undefined;
}
