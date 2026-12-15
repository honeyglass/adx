/**
 * The schema of what a write of a plan answers, so an effect can declare it as its output.
 *
 * Written: what files.write and files.update answer, with the changes of a file it replaces.
 *
 * @example const note = effect({ description: 'writes a note', output: Written, plan });
 */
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
