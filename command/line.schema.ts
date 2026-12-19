/**
 * The schema of a step as the command line writes it.
 *
 * LineStep: one step as the command line writes it, in next and in the next of an issue: what it
 * does, the line an agent runs word for word, and the fields the caller still gives.
 *
 * @example const parsed = answerSchema(z.unknown(), LineStep).safeParse(json);
 */
import { z } from 'zod';

/** One step as the command line writes it, in next and in the next of an issue. */
export const LineStep = z.strictObject({
  description: z.string(),
  command: z.string().optional(),
  requires: z.array(z.string()).optional(),
});
export type LineStep = z.output<typeof LineStep>;
