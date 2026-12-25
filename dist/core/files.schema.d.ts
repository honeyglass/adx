import { z } from 'zod';
export declare const Written: z.ZodObject<{
    file: z.ZodString;
    bytes: z.ZodNumber;
    replaces: z.ZodBoolean;
    unchanged: z.ZodOptional<z.ZodLiteral<true>>;
    changes: z.ZodOptional<z.ZodObject<{
        added: z.ZodArray<z.ZodString>;
        changed: z.ZodArray<z.ZodString>;
        removed: z.ZodArray<z.ZodString>;
        more: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type Written = z.output<typeof Written>;
