import { z } from 'zod';
export declare const ToolStep: z.ZodObject<{
    description: z.ZodString;
    tool: z.ZodOptional<z.ZodString>;
    arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    requires: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type ToolStep = z.output<typeof ToolStep>;
