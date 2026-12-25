import { z } from 'zod';
export type Schemas = {
    readonly [name: string]: z.ZodType;
};
export declare const jsonSchemaOf: (schema: z.core.$ZodType, io: "input" | "output") => z.core.ZodStandardJSONSchemaPayload<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
export declare const bareSchemaOf: (schema: z.core.$ZodType) => z.core.ZodStandardJSONSchemaPayload<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
