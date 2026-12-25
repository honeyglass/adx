import { z } from 'zod';
import type { Failure } from '#core';
export declare const Answer: z.ZodObject<{
    ok: z.ZodBoolean;
    code: z.ZodEnum<{
        OK: "OK";
        PLANNED: "PLANNED";
        APPLIED: "APPLIED";
        REFUSED: "REFUSED";
    }>;
    action: z.ZodEnum<{
        none: "none";
        fix: "fix";
        retry: "retry";
        ask: "ask";
        bug: "bug";
    }>;
    state: z.ZodString;
    result: z.ZodNullable<z.ZodUnknown>;
    issues: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
        message: z.ZodString;
        hint: z.ZodString;
        values: z.ZodOptional<z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        next: z.ZodArray<z.ZodObject<{
            description: z.ZodString;
            command: z.ZodOptional<z.ZodString>;
            requires: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    next: z.ZodArray<z.ZodObject<{
        description: z.ZodString;
        command: z.ZodOptional<z.ZodString>;
        requires: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type Answer = z.output<typeof Answer>;
export declare const Started: z.ZodObject<{
    name: z.ZodString;
    skill: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const Overview: z.ZodObject<{
    commands: z.ZodArray<z.ZodObject<{
        command: z.ZodString;
    }, z.core.$strip>>;
    schemas: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
    }, z.core.$strip>>;
    roots: z.ZodArray<z.ZodObject<{
        root: z.ZodString;
        variable: z.ZodOptional<z.ZodString>;
        location: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    remotes: z.ZodDefault<z.ZodArray<z.ZodObject<{
        remote: z.ZodString;
    }, z.core.$strip>>>;
    programs: z.ZodDefault<z.ZodArray<z.ZodObject<{
        program: z.ZodString;
    }, z.core.$strip>>>;
    codes: z.ZodDefault<z.ZodArray<z.ZodObject<{
        code: z.ZodString;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const Facts: z.ZodObject<{
    options: z.ZodArray<z.ZodObject<{
        option: z.ZodOptional<z.ZodString>;
        field: z.ZodOptional<z.ZodString>;
        type: z.ZodString;
        required: z.ZodOptional<z.ZodBoolean>;
        repeats: z.ZodOptional<z.ZodBoolean>;
        lists: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>;
    example: z.ZodOptional<z.ZodUnknown>;
    answer: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strip>;
export type Facts = z.output<typeof Facts>;
export declare const isField: (entry: Facts["options"][number]) => entry is Facts["options"][number] & {
    field: string;
};
export declare const Listed: z.ZodObject<{
    option: z.ZodLiteral<"fields">;
    values: z.ZodArray<z.ZodObject<{
        value: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare function answerIn(stdout: string): {
    answer: {
        ok: boolean;
        code: "OK" | "PLANNED" | "APPLIED" | "REFUSED";
        action: "none" | "fix" | "retry" | "ask" | "bug";
        state: string;
        result: unknown;
        issues: {
            code: string;
            message: string;
            hint: string;
            next: {
                description: string;
                command?: string | undefined;
                requires?: string[] | undefined;
            }[];
            path?: string | undefined;
            values?: {
                value: string;
                description?: string | undefined;
            }[] | undefined;
        }[];
        next: {
            description: string;
            command?: string | undefined;
            requires?: string[] | undefined;
        }[];
    } | undefined;
    beside: string;
};
export declare const resultOf: <ResultSchema extends z.ZodType>(answer: Answer | undefined, schema: ResultSchema) => z.core.output<ResultSchema> | undefined;
export declare function fingerprintsIn(text: string | undefined): Record<string, Record<string, string>>;
export declare function keysIn(text: string | undefined): string[];
export declare function fieldsIn(answer: Answer | undefined): string[] | undefined;
export declare function otherFieldsIn(result: unknown, field: string, paged: boolean): string[];
export declare function failuresIn(schema: Record<string, unknown>, answer: unknown): Failure[];
