import type { Checked, Schema, Stored } from '#core';
/** One format: its number, its schema, and the read of its fields up to the current format. */
type Format<Current> = {
    readonly version: number;
    readonly schema: Schema;
    read(fields: unknown): {
        data: Current;
    } | {
        failure: string;
    };
};
export declare function stored<FormatSchema extends Schema>(name: string, version: number, schema: FormatSchema): Stored<Checked<FormatSchema>>;
/** A kind made some other way than with stored() has no formats adx can check. */
export declare const formatsOf: (kind: Stored<unknown, never>) => readonly Format<unknown>[];
export declare const isVersion: (version: unknown) => version is number;
export {};
