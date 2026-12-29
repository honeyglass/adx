import {
  brokenLinesIn,
  failuresOf,
  invalidInput,
  safeParse,
  unknownKeysIn,
  withSchemaPlace,
} from '#core';
import type { Checked, Issue, Path, Schema, Unmixed } from '#core';

export function check<PartSchema extends Schema, const At extends string>(
  schema: PartSchema & Unmixed<PartSchema>,
  value: unknown,
  path: Path<At>,
  options?: { as: Schema },
):
  | { data: Checked<PartSchema>; issues: null }
  | { data: null; issues: [Issue<At>, ...Issue<At>[]] } {
  const parsed = safeParse(schema, value);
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
  return { data: null, issues: [invalidInput.at(path, parsed.error.message)] };
}
