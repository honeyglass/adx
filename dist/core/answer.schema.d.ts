/**
 * The shape of every answer adx writes, around the result of one command.
 *
 * answerSchema: the answer, a strict object at every depth around the result, with the schema
 * of the result.
 *
 * The shape stands here once: the type Answer, its action, the step of the answer and the answer
 * the test kit reads all take it from this schema.
 *
 * @example const parsed = answerSchema(z.unknown()).safeParse(json);
 */
import { z } from 'zod';
import type { Schema } from './command.schema.ts';
/**
 * @param result - the schema of the result of one command
 * @returns the schema of the answer, every key required: a result that is none is null
 */
export declare function answerSchema<ResultSchema extends Schema>(result: ResultSchema): z.ZodObject<{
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
    result: z.ZodNullable<ResultSchema>;
    issues: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
        message: z.ZodString;
        hint: z.ZodString;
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
