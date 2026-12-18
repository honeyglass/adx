import type { Existing } from '#core';
type Maybe<Value> = Value | Promise<Value>;
/** The function as a method, so the one of every typed existing() fits it without a cast. */
type ExistingSource = {
    source(input: Readonly<Record<string, unknown>>): Maybe<readonly string[]>;
};
/** For a new name: answers the names that already exist. It refuses nothing. */
export declare function existing<Fields>(source: (input: Partial<Fields>) => Maybe<string[]>): Existing<Fields>;
/** @returns what answers the names of an existing(), or undefined for any other value */
export declare const existingOf: (value: object) => ExistingSource | undefined;
export {};
