import { z } from 'zod';

export const LineStep = z.strictObject({
  description: z.string(),
  command: z.string().optional(),
  requires: z.array(z.string()).optional(),
});
export type LineStep = z.output<typeof LineStep>;
