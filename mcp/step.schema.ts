import { z } from 'zod';

export const ToolStep = z.strictObject({
  description: z.string(),
  tool: z.string().optional(),
  arguments: z.record(z.string(), z.unknown()).optional(),
  requires: z.array(z.string()).optional(),
});
export type ToolStep = z.output<typeof ToolStep>;
