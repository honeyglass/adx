import { z } from 'zod';
export declare const LineStep: z.ZodObject<{
    description: z.ZodString;
    command: z.ZodOptional<z.ZodString>;
    requires: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type LineStep = z.output<typeof LineStep>;
