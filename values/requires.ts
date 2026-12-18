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
 * finds out. Nothing is refused when requires() is called: a source answers it while a call runs,
 * and adx refuses with one MISSING_VALUE issue per field it names. A call of neither shape, which
 * only a tool without types can make, gives a source whose answer adx refuses as DECLARATION.
 *
 * @example const labels = requires(['project'], ({ project }) => labelsOf(project));
 * @example if (project === 'shop' && team === undefined) return requires('team');
 */
import { requirementBrand } from '#core';
import type { Issue, PossibleValue, Refused, Requirement, Source } from '#core';

type Maybe<Value> = Value | Promise<Value>;

const requiredBy = new WeakMap<object, readonly string[]>();

class Required<Field extends string> implements Requirement<Field> {
  declare readonly [requirementBrand]: Field;
}

/**
 * Returned by a source whose need depends on a value: the fields that are missing now.
 * Name every field that is surely missing at this point; adx refuses with one issue per field.
 */
export function requires<Field extends string>(...fields: [Field, ...Field[]]): Requirement<Field>;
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
  ...args: unknown[]
): Requirement<string> | Source<Record<string, unknown>> | typeof misshaped {
  if (areFields(args)) return requirement(args);
  const [fields, source, ...rest] = args;
  if (areFields(fields) === false || isSource(source) === false || rest.length > 0)
    return misshaped;
  const wrapper: Source<Record<string, unknown>> = (input, ctx) => {
    const [missing, ...more] = fields.filter(field => isGiven(input, field) === false);
    return missing === undefined ? source(input, ctx) : requirement([missing, ...more]);
  };
  return wrapper;
}

/** @returns the fields a requires() names, or undefined for a value it did not make */
export const requiresOf = (made: object) => requiredBy.get(made);

// The two shapes requires takes, at run, where a tool without types may pass anything: one or
// more field names, or a list of them with a source.
const areFields = (value: unknown): value is readonly [string, ...string[]] =>
  Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string');

const isSource = (value: unknown): value is Source<Record<string, unknown>> =>
  typeof value === 'function';

// A call of neither shape: a source that answers nothing adx reads, so ask.ts refuses it as
// DECLARATION, whether it stands in `values` or a source returns it.
const misshaped = (): undefined => undefined;

function requirement<Field extends string>(
  fields: readonly [Field, ...Field[]],
): Requirement<Field> {
  const made = new Required<Field>();
  requiredBy.set(made, fields);
  return made;
}

/** @returns whether the input holds the field with a value; a key of its prototype is none */
export const isGiven = (input: Readonly<Record<string, unknown>>, field: string) =>
  Object.hasOwn(input, field) && input[field] !== undefined;
