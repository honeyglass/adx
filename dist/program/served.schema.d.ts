/**
 * The schemas of the kit's own route for programs, whose bodies come from outside the process.
 *
 * Head: the first line of the kit's response, what the mock plays and the files after it.
 * Asked: what a tool posts to the route, the arguments of the run.
 *
 * @example const head = Head.safeParse(json.data);
 */
import { z } from 'zod';
/** The head of a response: what the mock plays, the files by their place and their length. */
export declare const Head: z.ZodUnion<readonly [z.ZodObject<{
    leaves: z.ZodArray<z.ZodTuple<[z.ZodString, z.ZodNumber], null>>;
}, z.core.$strict>, z.ZodObject<{
    exit: z.ZodNumber;
    said: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    missing: z.ZodLiteral<true>;
}, z.core.$strict>, z.ZodObject<{
    late: z.ZodLiteral<true>;
}, z.core.$strict>]>;
export type Head = z.output<typeof Head>;
/** What a tool posts to the route: the arguments of the run, each place by its name. */
export declare const Asked: z.ZodObject<{
    args: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
