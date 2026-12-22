/**
 * The shape of every answer adx writes, around the result of one command and the step of a way.
 *
 * PossibleValue: one value a field takes, in a listing answer and in `values` of an issue.
 * Answer, AnswerIssue: the answer as the schema checks it, of a success or of a refusal, all seven
 * keys in the order of the schema, `Output` its result and `Next` one step in the form of the way
 * that writes it; and one issue of it.
 * answerSchema: the answer, a strict object at every depth around the result and the steps, with
 * the schema of the result and the schema of one step as the way writes it.
 *
 * The shape stands here once: the type Answer, its action, its issue and the answer the test kit
 * reads all take it from this schema. The step comes from the way that writes the answer, such as
 * the command line, which writes a step as a line; core/ declares the form of no way.
 *
 * @example const parsed = answerSchema(z.unknown(), LineStep).safeParse(json);
 */
import { z } from 'zod';
import type { Checked, Schema } from './command.schema.ts';
/** One value a field takes, as a source answers it and as a listing and an issue show it. */
export declare const PossibleValue: z.ZodObject<{
    value: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PossibleValue = z.output<typeof PossibleValue>;
/** The answer of one call, `Output` its result, `Next` one step in the form of its way. */
export interface Answer<Output, Next> extends Checked<ReturnType<typeof answerSchema<z.ZodType<Output>, z.ZodType<Next>>>> {
}
/** One issue of a refusal, as the answer writes it, each step in the form `Next`. */
export type AnswerIssue<Next> = Answer<unknown, Next>['issues'][number];
/**
 * @param result - the schema of the result of one command
 * @param step - the schema of one step as the way writes it, in next and in the next of an issue
 * @returns the schema of the answer, every key required: a result that is none is null
 */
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
