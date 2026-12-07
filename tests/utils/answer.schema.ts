/**
 * The answer every adx tool writes, as the type Answer of src/core/answer.ts holds it.
 *
 * Step, Issue: one next step, and one issue of a refusal.
 * answerSchema: the answer, with the schema of the result of one command.
 */
import { z } from 'zod';

export const Step = z.strictObject({
  description: z.string(),
  command: z.string().optional(),
  requires: z.array(z.string()).optional(),
});

export const Issue = z.strictObject({
  code: z.string(),
  path: z.string().optional(),
  message: z.string(),
  hint: z.string(),
  command: z.string().optional(),
});

export const answerSchema = <R extends z.ZodType>(result: R) =>
  z.strictObject({
    ok: z.boolean(),
    applied: z.boolean().optional(),
    action: z.enum(['fix', 'retry', 'ask', 'bug']).optional(),
    state: z.string().optional(),
    result: result.optional(),
    next: z.array(Step).optional(),
    issues: z.array(Issue).optional(),
  });
