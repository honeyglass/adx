import type { Existing } from '../core/index.ts';
type Maybe<T> = T | Promise<T>;
/** The function as a method, so the one of every typed existing() fits it without a cast. */
type ExistingSource = {
    source(input: Readonly<Record<string, unknown>>): Maybe<readonly string[]>;
};
/** For a new name: answers the names that already exist. It refuses nothing. */
export declare function existing<I>(source: (input: Partial<I>) => Maybe<string[]>): Existing<I>;
/** @returns what answers the names of an existing(), or undefined for any other value */
export declare const existingOf: (value: object) => ExistingSource | undefined;
export {};
