import type { Checked, Schema, Stored, Unmixed } from '#core';
type Format<Current> = {
    readonly version: number;
    readonly schema: Schema;
    read(fields: unknown): {
        data: Current;
    } | {
        failure: string;
    };
};
export declare function stored<FormatSchema extends Schema>(name: string, version: number, schema: FormatSchema & Unmixed<FormatSchema>): Stored<Checked<FormatSchema>>;
export declare const formatsOf: (kind: Stored<unknown, never>) => readonly Format<unknown>[];
export declare const isVersion: (version: unknown) => version is number;
export {};
