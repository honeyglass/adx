import { z } from 'zod';
import type { Checked, Schema } from './command.schema.ts';
import { VALUES_LIMIT } from './limits.ts';

export const PossibleValue = z.strictObject({
  value: z.string(),
  description: z.string().optional(),
});
export type PossibleValue = z.output<typeof PossibleValue>;

export interface Answer<Output, Next> extends Checked<
  ReturnType<typeof answerSchema<z.ZodType<Output>, z.ZodType<Next>>>
> {}

export type AnswerIssue<Next> = Answer<unknown, Next>['issues'][number];

export function answerSchema<ResultSchema extends Schema, StepSchema extends Schema>(
  result: ResultSchema,
  step: StepSchema,
) {
  return z.strictObject({
    ok: z.boolean(),
    code: z.enum(['OK', 'PLANNED', 'APPLIED', 'REFUSED']),
    action: z.enum(['none', 'fix', 'retry', 'ask', 'bug']),
    state: z.string(),
    result: z.nullable(result),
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
