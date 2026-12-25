import { z } from 'zod';

export const Written = z.object({
  file: z.string(),
  bytes: z.number(),
  replaces: z.boolean(),
  unchanged: z.literal(true).optional(),
  changes: z
    .object({
      added: z.array(z.string()),
      changed: z.array(z.string()),
      removed: z.array(z.string()),
      more: z.number(),
    })
    .optional(),
});

export type Written = z.output<typeof Written>;
