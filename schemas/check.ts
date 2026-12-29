import {
  brokenLinesIn,
  failuresOf,
  invalidInput,
  otherVersionIssue,
  refusedWith,
  safeParse,
  UNKNOWN_STATE,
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
  const named = options?.as ?? schema;
  const other =
    otherVersionIssue('check', schema, undefined) ??
    (named === schema ? undefined : otherVersionIssue('the as of check', named, undefined));
  if (other !== undefined) throw refusedWith([other], UNKNOWN_STATE);
  const parsed = safeParse(schema, value);
  const failures = [
    ...unknownKeysIn(schema, value),
    ...brokenLinesIn(schema, value),
    ...(parsed.success ? [] : parsed.error.issues.flatMap(failuresOf)),
  ];
  const [field, ...within] = path;
  const place = { root: schema, value, named };
  const [first, ...rest] = failures.map(({ below, message }) =>
    withSchemaPlace(invalidInput.at([field, ...within, ...below], message), { ...place, below }),
  );
  if (first !== undefined) return { data: null, issues: [first, ...rest] };
  if (parsed.success) return { data: parsed.data, issues: null };
  return { data: null, issues: [invalidInput.at(path, parsed.error.message)] };
}
