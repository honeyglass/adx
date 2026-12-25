import { z } from 'zod';
import { EXIT_MAX } from './limits.ts';

export const Head = z.union([
  z.strictObject({ leaves: z.array(z.tuple([z.string(), z.number().int().nonnegative()])) }),
  z.strictObject({ exit: z.number().int().min(0).max(EXIT_MAX), said: z.string() }),
  z.strictObject({ missing: z.literal(true) }),
  z.strictObject({ late: z.literal(true) }),
]);

export type Head = z.output<typeof Head>;

export const Asked = z.strictObject({ args: z.array(z.string()) });
