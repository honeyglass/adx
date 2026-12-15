import { z } from 'zod';
import type { Failure } from '#core';
export declare const Answer: z.ZodObject<{
    ok: z.ZodBoolean;
    applied: z.ZodOptional<z.ZodBoolean>;
    action: z.ZodOptional<z.ZodEnum<{
        fix: "fix";
        retry: "retry";
        ask: "ask";
        bug: "bug";
    }>>;
    state: z.ZodOptional<z.ZodString>;
    result: z.ZodOptional<z.ZodUnknown>;
    next: z.ZodOptional<z.ZodArray<z.ZodObject<{
        description: z.ZodString;
        command: z.ZodOptional<z.ZodString>;
        requires: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>>;
    issues: z.ZodOptional<z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
        message: z.ZodString;
        hint: z.ZodString;
        command: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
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
    schemas: z.ZodArray<z.ZodString>;
    roots: z.ZodArray<z.ZodObject<{
        root: z.ZodString;
        variable: z.ZodOptional<z.ZodString>;
        location: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    remotes: z.ZodDefault<z.ZodArray<z.ZodString>>;
    programs: z.ZodDefault<z.ZodArray<z.ZodObject<{
        program: z.ZodString;
    }, z.core.$strip>>>;
    codes: z.ZodDefault<z.ZodArray<z.ZodObject<{
        code: z.ZodString;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const Facts: z.ZodObject<{
    fields: z.ZodArray<z.ZodObject<{
        field: z.ZodString;
        option: z.ZodOptional<z.ZodString>;
        type: z.ZodString;
        required: z.ZodOptional<z.ZodBoolean>;
        repeats: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>;
    options: z.ZodArray<z.ZodObject<{
        option: z.ZodString;
    }, z.core.$strip>>;
    lists: z.ZodArray<z.ZodString>;
    example: z.ZodOptional<z.ZodUnknown>;
    output: z.ZodOptional<z.ZodUnknown>;
    answer: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strip>;
export type Facts = z.output<typeof Facts>;
/**
 * @param stdout - what a call wrote to stdout
 * @returns the answer of its last line, and what stands before that line
 */
export declare function answerIn(stdout: string): {
    answer: {
        ok: boolean;
        applied?: boolean | undefined;
        action?: "fix" | "retry" | "ask" | "bug" | undefined;
        state?: string | undefined;
        result?: unknown;
        next?: {
            description: string;
            command?: string | undefined;
            requires?: string[] | undefined;
        }[] | undefined;
        issues?: {
            code: string;
            message: string;
            hint: string;
            path?: string | undefined;
            command?: string | undefined;
        }[] | undefined;
    } | undefined;
    beside: string;
};
/** @returns the result parsed by the schema, or undefined for one of another shape */
export declare const resultOf: <S extends z.ZodType>(answer: Answer | undefined, schema: S) => z.core.output<S> | undefined;
/**
 * A file that holds no table of fingerprints counts as none, and the kit writes it anew.
 *
 * @param text - the text of adx.stored.json, or undefined when there is none
 * @returns the fingerprint of each version, per kind
 */
export declare function fingerprintsIn(text: string | undefined): Record<string, Record<string, string>>;
/** @returns the keys of the object a --input value holds, none for any other text */
export declare function keysIn(text: string | undefined): string[];
/**
 * The kit words its own failures, as adx does for a result: a key the schema does not declare
 * comes from unknownKeysIn for a loose object and from Zod's unrecognized_keys for a strict one,
 * one failure per key. The schema comes from the tool, so one no reader takes, or whose kinds the
 * walk does not know, is one failure, never a crash of the probe.
 *
 * @param schema - the JSON Schema of the answer, as `schema <command>` shows it
 * @param answer - one answer of the command
 * @returns each place where the answer fails the schema, or one at the top for a schema that
 * cannot be read
 */
export declare function failuresIn(schema: Record<string, unknown>, answer: unknown): Failure[];
