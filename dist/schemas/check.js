import { brokenLinesIn, failuresOf, invalidInput, safeParse, unknownKeysIn, withSchemaPlace, } from '#core';
export function check(schema, value, path, options) {
    const parsed = safeParse(schema, value);
    const failures = [
        ...unknownKeysIn(schema, value),
        ...brokenLinesIn(schema, value),
        ...(parsed.success ? [] : parsed.error.issues.flatMap(failuresOf)),
    ];
    const [field, ...within] = path;
    const place = { root: schema, value, named: options?.as ?? schema };
    const [first, ...rest] = failures.map(({ below, message }) => withSchemaPlace(invalidInput.at([field, ...within, ...below], message), { ...place, below }));
    if (first !== undefined)
        return { data: null, issues: [first, ...rest] };
    if (parsed.success)
        return { data: parsed.data, issues: null };
    return { data: null, issues: [invalidInput.at(path, parsed.error.message)] };
}
