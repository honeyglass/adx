import { z } from 'zod';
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
export declare const Asked: z.ZodObject<{
    args: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
