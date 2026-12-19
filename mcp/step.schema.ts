/**
 * The schema of a step as MCP writes it.
 *
 * ToolStep: one step as MCP writes it, in next and in the next of an issue: what it does, the tool
 * it calls with its arguments, and the fields the caller still gives.
 *
 * @example const parsed = answerSchema(z.unknown(), ToolStep).safeParse(json);
 */
import { z } from 'zod';

/** One step as MCP writes it: a tool with its arguments, for a way without a command line. */
export const ToolStep = z.strictObject({
  description: z.string(),
  tool: z.string().optional(),
  arguments: z.record(z.string(), z.unknown()).optional(),
  requires: z.array(z.string()).optional(),
});
export type ToolStep = z.output<typeof ToolStep>;
