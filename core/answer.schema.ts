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

// One shape for a step, in next and in the next of an issue.
const NextStep = z.strictObject({
  description: z.string(),
  command: z.string().optional(),
  requires: z.array(z.string()).optional(),
});

/**
 * @param result - the schema of the result of one command
 * @returns the schema of the answer, every key required: a result that is none is null
 */
export function answerSchema<ResultSchema extends Schema>(result: ResultSchema) {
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
        next: z.array(NextStep),
      }),
    ),
    next: z.array(NextStep),
  });
}
