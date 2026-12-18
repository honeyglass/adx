import type { Checked, Issue, Path, Schema } from '#core';
/**
 * @param schema - the schema the part must pass
 * @param value - the part
 * @param path - where the part stands: a field of the command first, then keys and indexes
 * @param options - `as`, the schema the issues name in place of the checked one
 * @returns the checked value with `issues: null`, or `data: null` with at least one issue
 * @throws a bug refusal, DECLARATION, for a schema of a kind the check cannot look into
 */
export declare function check<PartSchema extends Schema, const At extends string>(schema: PartSchema, value: unknown, path: Path<At>, options?: {
    as: Schema;
}): {
    data: Checked<PartSchema>;
    issues: null;
} | {
    data: null;
    issues: [Issue<At>, ...Issue<At>[]];
};
