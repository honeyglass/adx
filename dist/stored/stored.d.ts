import type { Checked, Schema, Stored } from '#core';
/** One format: its number, its schema, and the read of its fields up to the current format. */
type Format<T> = {
    readonly version: number;
    readonly schema: Schema;
    read(fields: unknown): {
        data: T;
    } | {
        failure: string;
    };
};
export declare function stored<S extends Schema>(name: string, version: number, schema: S): Stored<Checked<S>>;
/** A kind made some other way than with stored() has no formats adx can check. */
export declare const formatsOf: (kind: Stored<unknown, never>) => readonly Format<unknown>[];
export declare const isVersion: (version: unknown) => version is number;
export {};
