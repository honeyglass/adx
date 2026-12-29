import { z } from 'zod';
import type { Issue, OptionType, Schema } from '#core';
import type { PossibleValue } from '#core';
import type { Kind } from './runner.ts';
import type { Obj, Spec } from './types.ts';
export type FieldOf = {
    field: string;
    type: OptionType;
    repeats: boolean;
    required: boolean;
    description?: string;
    default?: unknown;
};
export declare function inputOf(spec: Spec, global: Obj | undefined): Obj;
export declare function sharedWithGlobal(spec: Spec, global: Obj | undefined): string[];
export declare function fieldsOf(schema: Obj): FieldOf[];
export declare function parsedBy(schema: Obj, value: unknown): {
    data: {
        [x: string]: unknown;
    };
    issues: never[];
} | {
    data: null;
    issues: Issue<string>[];
};
export declare function knownOf(schema: Obj, given: Readonly<Record<string, unknown>>): {
    data: Record<string, unknown>;
    issues: Issue<string>[];
};
export declare function enumValuesOf(schema: Obj, field: string): PossibleValue[] | undefined;
export declare function acceptsValue(schema: Obj, field: string, value: unknown): boolean;
export declare function answerFieldsOf(output: z.core.$ZodType): PossibleValue[];
export declare function resultOf(spec: Spec, kind: Kind): Schema;
export declare function listingOf(item: Schema): Obj;
export declare function optionsIn(given: unknown, taken: {
    options: readonly string[];
    roots: readonly string[];
}): {
    input: unknown;
    options: {
        dryRun?: boolean;
        replace?: boolean;
        cursor?: string;
        fields?: string[];
    };
    directories: Record<string, string>;
    issues: Issue[];
};
