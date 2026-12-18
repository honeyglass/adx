/**
 * A part of the input checked in the handler, such as a part whose schema stored data picks.
 *
 * check: the checked value, or one INVALID_INPUT issue per problem, each at the path plus its
 * place.
 *
 * A key an object of the schema does not name is a problem too, as in the input of a command.
 *
 * check() refuses no value: the handler reports the issues with refuse(), beside issues of other
 * checks, so one answer names them all. A schema of a kind the check cannot look into, such as a
 * map, is a DECLARATION error it throws, since no value could pass it checked; a schema the tool
 * lists is refused at startup already. The issues carry their schema place, which names the
 * checked schema, so the tool that answers them names the schema the tool registers, or the schema
 * of the command that ran. With `as`, that schema stands in for the checked one; what is checked
 * does not change.
 *
 * @example const said = check(ABOUT[friend.kind], about, ['about']);
 */
import { brokenLinesIn, failuresOf, invalidInput, unknownKeysIn, withSchemaPlace } from '#core';
import type { Checked, Issue, Path, Schema } from '#core';

/**
 * @param schema - the schema the part must pass
 * @param value - the part
 * @param path - where the part stands: a field of the command first, then keys and indexes
 * @param options - `as`, the schema the issues name in place of the checked one
 * @returns the checked value with `issues: null`, or `data: null` with at least one issue
 * @throws a bug refusal, DECLARATION, for a schema of a kind the check cannot look into
 */
export function check<PartSchema extends Schema, const At extends string>(
  schema: PartSchema,
  value: unknown,
  path: Path<At>,
  options?: { as: Schema },
):
  | { data: Checked<PartSchema>; issues: null }
  | { data: null; issues: [Issue<At>, ...Issue<At>[]] } {
  const parsed = schema.safeParse(value);
  const failures = [
    ...unknownKeysIn(schema, value),
    ...brokenLinesIn(schema, value),
    ...(parsed.success ? [] : parsed.error.issues.flatMap(failuresOf)),
  ];
  const [field, ...within] = path;
  const place = { root: schema, value, named: options?.as ?? schema };
  const [first, ...rest] = failures.map(({ below, message }) =>
    withSchemaPlace(invalidInput.at([field, ...within, ...below], message), { ...place, below }),
  );
  if (first !== undefined) return { data: null, issues: [first, ...rest] };
  if (parsed.success) return { data: parsed.data, issues: null };
  // Zod names at least one issue; the part itself stands in for a parse that names none.
  return { data: null, issues: [invalidInput.at(path, parsed.error.message)] };
}
