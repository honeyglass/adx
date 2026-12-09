/**
 * The schemas of the kit's own route for programs, whose bodies come from outside the process.
 *
 * Head: the first line of the kit's response, what the mock plays and the files after it.
 * Asked: what a tool posts to the route, the arguments of the run.
 *
 * @example const head = Head.safeParse(json.data);
 */
import { z } from 'zod';
import { EXIT_MAX } from './limits.ts';

/** The head of a response: what the mock plays, the files by their place and their length. */
export const Head = z.union([
  z.strictObject({ leaves: z.array(z.tuple([z.string(), z.number().int().nonnegative()])) }),
  z.strictObject({ exit: z.number().int().min(0).max(EXIT_MAX), said: z.string() }),
  z.strictObject({ missing: z.literal(true) }),
  z.strictObject({ late: z.literal(true) }),
]);

export type Head = z.output<typeof Head>;

/** What a tool posts to the route: the arguments of the run, each place by its name. */
export const Asked = z.strictObject({ args: z.array(z.string()) });
