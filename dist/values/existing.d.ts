import type { Existing, Maybe } from '#core';
type ExistingSource = {
    source(input: Readonly<Record<string, unknown>>): Maybe<readonly string[]>;
};
export declare function existing<Fields>(source: (input: Partial<Fields>) => Maybe<string[]>): Existing<Fields>;
export declare const existingOf: (value: object) => ExistingSource | undefined;
export {};
