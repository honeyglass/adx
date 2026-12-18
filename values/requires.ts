/**
 * The fields a source needs before it can list its values, in either of two forms.
 *
 * requires, requiresOf: the answer of a source, or a source around one whose need is fixed; and
 * the fields an answer names.
 * isGiven: whether the input holds a field with a value, so a source needs it no more.
 *
 * A source that always needs the same fields stands in `requires(fields, source)`: for the listed
 * fields that are missing it answers what `requires(...missing)` answers, and calls `source` only
 * with all of them. A source whose need depends on a value returns `requires(...fields)` where it
 * finds out. Nothing is checked when requires() is called: a source answers it while a call runs,
 * and adx refuses with one MISSING_VALUE issue per field it names.
 *
 * @example const labels = requires(['project'], ({ project }) => labelsOf(project));
 * @example if (project === 'shop' && team === undefined) return requires('team');
 */
import { requirementBrand } from '#core';
import type { Issue, PossibleValue, Refused, Requirement, Source } from '#core';

type Maybe<T> = T | Promise<T>;

const requiredBy = new WeakMap<object, readonly string[]>();

class Required<K extends string> implements Requirement<K> {
  declare readonly [requirementBrand]: K;
}

/**
 * Returned by a source whose need depends on a value: the fields that are missing now.
 * Name every field that is surely missing at this point; adx refuses with one issue per field.
 */
export function requires<K extends string>(...fields: [K, ...K[]]): Requirement<K>;
/**
 * Around a source that always needs other fields first. adx refuses with one MISSING_VALUE per
 * listed field that is missing, and calls `source` only with all of them.
 */
export function requires<const Field extends string, Value = string>(
  fields: readonly [Field, ...Field[]],
  source: (
    input: { readonly [Key in Field]: Value },
    ctx: { refuse: (...issues: [Issue<Field>, ...Issue<Field>[]]) => Refused<Field> },
  ) => Maybe<PossibleValue[] | Refused<Field>>,
): Source<{ [Key in Field]: NoInfer<Value> }>;
export function requires(
  ...args: Names | Wrapper
): Requirement<string> | Source<Record<string, unknown>> {
  if (isNames(args)) return requirement(args);
  const [fields, source] = args;
  return (input, ctx) => {
    const [missing, ...more] = fields.filter(field => isGiven(input, field) === false);
    return missing === undefined ? source(input, ctx) : requirement([missing, ...more]);
  };
}

/** @returns the fields a requires() names, or undefined for a value it did not make */
export const requiresOf = (made: object) => requiredBy.get(made);

type Names = [string, ...string[]];

// The wrapper as it runs: the source gets the input of the call and the ctx of every source.
type Wrapper = [
  fields: readonly [string, ...string[]],
  source: (
    input: Readonly<Record<string, unknown>>,
    ctx: { refuse: (...issues: [Issue, ...Issue[]]) => Refused },
  ) => Maybe<PossibleValue[] | Requirement<string> | Refused>,
];

// The two forms differ by their first argument: names, or the list of the wrapper.
const isNames = (args: Names | Wrapper): args is Names => typeof args[0] === 'string';

function requirement<K extends string>(fields: readonly [K, ...K[]]): Requirement<K> {
  const made = new Required<K>();
  requiredBy.set(made, fields);
  return made;
}

/** @returns whether the input holds the field with a value; a key of its prototype is none */
export const isGiven = (input: Readonly<Record<string, unknown>>, field: string) =>
  Object.hasOwn(input, field) && input[field] !== undefined;
