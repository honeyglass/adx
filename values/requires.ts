import { requirementBrand } from '#core';
import type { Issue, Maybe, PossibleValue, Refused, Requirement, Source } from '#core';

const requiredBy = new WeakMap<object, readonly string[]>();

class Required<Field extends string> implements Requirement<Field> {
  declare readonly [requirementBrand]: Field;
}

export function requires<Field extends string>(...fields: [Field, ...Field[]]): Requirement<Field>;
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

export const requiresOf = (made: object) => requiredBy.get(made);

const areFields = (value: unknown): value is readonly [string, ...string[]] =>
  Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string');

const isSource = (value: unknown): value is Source<Record<string, unknown>> =>
  typeof value === 'function';

const misshaped = (): undefined => undefined;

function requirement<Field extends string>(
  fields: readonly [Field, ...Field[]],
): Requirement<Field> {
  const made = new Required<Field>();
  requiredBy.set(made, fields);
  return made;
}

export const isGiven = (input: Readonly<Record<string, unknown>>, field: string) =>
  Object.hasOwn(input, field) && input[field] !== undefined;
