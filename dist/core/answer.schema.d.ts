import { z } from 'zod';
import type { Checked, Schema } from './command.schema.ts';
export declare const PossibleValue: z.ZodObject<{
    value: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PossibleValue = z.output<typeof PossibleValue>;
export interface Answer<Output, Next> extends Checked<ReturnType<typeof answerSchema<z.ZodType<Output>, z.ZodType<Next>>>> {
}
export type AnswerIssue<Next> = Answer<unknown, Next>['issues'][number];
export declare function answerSchema<ResultSchema extends Schema, StepSchema extends Schema>(result: ResultSchema, step: StepSchema): z.ZodObject<{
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
        values: z.ZodOptional<z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        next: z.ZodArray<StepSchema>;
    }, z.core.$strict>>;
    next: z.ZodArray<StepSchema>;
}, z.core.$strict>;
