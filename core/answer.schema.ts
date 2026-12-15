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
 * @returns the schema of the answer, every key optional but ok
 */
export function answerSchema<S extends Schema>(result: S) {
  return z.strictObject({
    ok: z.boolean(),
    applied: z.boolean().optional(),
    action: z.enum(['fix', 'retry', 'ask', 'bug']).optional(),
    state: z.string().optional(),
    result: result.optional(),
    next: z
      .array(
        z.strictObject({
          description: z.string(),
          command: z.string().optional(),
          requires: z.array(z.string()).optional(),
        }),
      )
      .optional(),
    issues: z
      .array(
        z.strictObject({
          code: z.string(),
          path: z.string().optional(),
          message: z.string(),
          hint: z.string(),
          command: z.string().optional(),
        }),
      )
      .optional(),
  });
}
