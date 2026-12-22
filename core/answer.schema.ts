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
import { VALUES_LIMIT } from './limits.ts';

/** One value a field takes, as a source answers it and as a listing and an issue show it. */
export const PossibleValue = z.strictObject({
  value: z.string(),
  description: z.string().optional(),
});
export type PossibleValue = z.output<typeof PossibleValue>;

/** The answer of one call, `Output` its result, `Next` one step in the form of its way. */
export interface Answer<Output, Next> extends Checked<
  ReturnType<typeof answerSchema<z.ZodType<Output>, z.ZodType<Next>>>
> {}

/** One issue of a refusal, as the answer writes it, each step in the form `Next`. */
export type AnswerIssue<Next> = Answer<unknown, Next>['issues'][number];

/**
 * @param result - the schema of the result of one command
 * @param step - the schema of one step as the way writes it, in next and in the next of an issue
 * @returns the schema of the answer, every key required: a result that is none is null
 */
export function answerSchema<ResultSchema extends Schema, StepSchema extends Schema>(
  result: ResultSchema,
  step: StepSchema,
) {
  return z.strictObject({
    ok: z.boolean(),
    code: z.enum(['OK', 'PLANNED', 'APPLIED', 'REFUSED']),
    action: z.enum(['none', 'fix', 'retry', 'ask', 'bug']),
    state: z.string(),
    result: result.nullable(),
    issues: z.array(
      z.strictObject({
        code: z.string(),
        path: z.string().optional(),
        message: z.string(),
        hint: z.string(),
        values: z.array(PossibleValue).max(VALUES_LIMIT).optional(),
        next: z.array(step),
      }),
    ),
    next: z.array(step),
  });
}
