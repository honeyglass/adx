import type { Issue, PossibleValue, Refused, Requirement, Source } from '#core';
type Maybe<Value> = Value | Promise<Value>;
/**
 * Returned by a source whose need depends on a value: the fields that are missing now.
 * Name every field that is surely missing at this point; adx refuses with one issue per field.
 */
export declare function requires<Field extends string>(...fields: [Field, ...Field[]]): Requirement<Field>;
/**
 * Around a source that always needs other fields first. adx refuses with one MISSING_VALUE per
 * listed field that is missing, and calls `source` only with all of them.
 */
export declare function requires<const Field extends string, Value = string>(fields: readonly [Field, ...Field[]], source: (input: {
    readonly [Key in Field]: Value;
}, ctx: {
    refuse: (...issues: [Issue<Field>, ...Issue<Field>[]]) => Refused<Field>;
}) => Maybe<PossibleValue[] | Refused<Field>>): Source<{
    [Key in Field]: NoInfer<Value>;
}>;
/** @returns the fields a requires() names, or undefined for a value it did not make */
export declare const requiresOf: (made: object) => readonly string[] | undefined;
/** @returns whether the input holds the field with a value; a key of its prototype is none */
export declare const isGiven: (input: Readonly<Record<string, unknown>>, field: string) => boolean;
export {};
