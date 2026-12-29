import { z } from 'zod';
import { VALUES_LIMIT } from "./limits.js";
export const PossibleValue = z.strictObject({
    value: z.string(),
    description: z.string().optional(),
});
export function answerSchema(result, step) {
    return z.strictObject({
        ok: z.boolean(),
        code: z.enum(['OK', 'PLANNED', 'APPLIED', 'REFUSED']),
        action: z.enum(['none', 'fix', 'retry', 'ask', 'bug']),
        state: z.string(),
        result: z.nullable(result),
        issues: z.array(z.strictObject({
            code: z.string(),
            path: z.string().optional(),
            message: z.string(),
            hint: z.string(),
            values: z.array(PossibleValue).max(VALUES_LIMIT).optional(),
            next: z.array(step),
        })),
        next: z.array(step),
    });
}
