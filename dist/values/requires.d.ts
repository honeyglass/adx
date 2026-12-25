import type { Issue, Maybe, PossibleValue, Refused, Requirement, Source } from '#core';
export declare function requires<Field extends string>(...fields: [Field, ...Field[]]): Requirement<Field>;
export declare function requires<const Field extends string, Value = string>(fields: readonly [Field, ...Field[]], source: (input: {
    readonly [Key in Field]: Value;
}, ctx: {
    refuse: (...issues: [Issue<Field>, ...Issue<Field>[]]) => Refused<Field>;
}) => Maybe<PossibleValue[] | Refused<Field>>): Source<{
    [Key in Field]: NoInfer<Value>;
}>;
export declare const requiresOf: (made: object) => readonly string[] | undefined;
export declare const isGiven: (input: Readonly<Record<string, unknown>>, field: string) => boolean;
