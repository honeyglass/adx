import type { Checked, Issue, Path, Schema } from '#core';
/**
 * @param schema - the schema the part must pass
 * @param value - the part
 * @param path - where the part stands: a field of the command first, then keys and indexes
 * @param options - `as`, the schema the issues name in place of the checked one
 * @returns the checked value with `issues: null`, or `data: null` with at least one issue
 * @throws a bug refusal, DECLARATION, for a schema of a kind the check cannot look into
 */
export declare function check<S extends Schema, const P extends string>(schema: S, value: unknown, path: Path<P>, options?: {
    as: Schema;
}): {
    data: Checked<S>;
    issues: null;
} | {
    data: null;
    issues: [Issue<P>, ...Issue<P>[]];
};
