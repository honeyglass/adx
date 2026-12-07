import { brokenLinesIn, failuresOf, invalidInput, placed, unknownKeysIn } from "../core/index.js";
/**
 * @param schema - the schema the part must pass
 * @param value - the part
 * @param path - where the part stands: a field of the command first, then keys and indexes
 * @param options - `as`, the schema the issues name in place of the checked one
 * @returns the checked value with `issues: null`, or `data: null` with at least one issue
 * @throws a bug refusal, DECLARATION, for a schema of a kind the check cannot look into
 */
export function check(schema, value, path, options) {
    const parsed = schema.safeParse(value);
    const failures = [
        ...unknownKeysIn(schema, value),
        ...brokenLinesIn(schema, value),
        ...(parsed.success ? [] : parsed.error.issues.flatMap(failuresOf)),
    ];
    const [field, ...within] = path;
    const place = { root: schema, value, named: options?.as ?? schema };
    const [first, ...rest] = failures.map(({ below, message }) => placed(invalidInput.at([field, ...within, ...below], message), { ...place, below }));
    if (first !== undefined)
        return { data: null, issues: [first, ...rest] };
    if (parsed.success)
        return { data: parsed.data, issues: null };
    // Zod names at least one issue; the part itself stands in for a parse that names none.
    return { data: null, issues: [invalidInput.at(path, parsed.error.message)] };
}
