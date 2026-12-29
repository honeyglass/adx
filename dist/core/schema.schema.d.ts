import { z } from 'zod';
import type { Obj } from './command.schema.ts';
type Part = string | number;
export type Failure = {
    below: Part[];
    message: string;
};
export declare function safeParse<AnySchema extends z.core.$ZodType>(schema: AnySchema, value: unknown): z.ZodSafeParseResult<z.core.output<AnySchema>>;
export declare function layersOf(schema: z.core.$ZodType): z.core.$ZodType[];
export declare const baseOf: (schema: z.core.$ZodType) => z.core.$ZodType;
export declare function schemasAlong(root: object, value: unknown, below: readonly Part[]): object[];
export declare function failuresOf(issue: z.core.$ZodIssue): Failure[];
export declare function checkedBy(schema: z.core.$ZodType, value: unknown, property: string): {
    data: unknown;
    failures: Failure[];
};
export declare function nearestIssues(issue: z.core.$ZodIssue): z.core.$ZodIssue[];
export declare function unknownKeysIn(schema: z.core.$ZodType, value: unknown, below?: Part[]): Failure[];
export declare function keysOf(schema: z.core.$ZodType): string[];
export declare const MULTILINE: z.core.$ZodCheck<string>;
export declare const ID: z.core.$ZodCheckRegex;
export declare function isId(schema: z.core.$ZodType, seen?: Set<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>): boolean;
export declare const isObject: (schema: z.core.$ZodType) => schema is Obj;
export declare function takesOtherKeys(schema: Obj): boolean;
export declare function brokenLinesIn(schema: z.core.$ZodType, value: unknown, below?: Part[]): Failure[];
export declare function unknownKindsIn(schema: z.core.$ZodType, below?: Part[], seen?: Set<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>): {
    below: Part[];
    kind: string;
}[];
export declare function schemasIn(schema: z.core.$ZodType, below?: Part[], seen?: Set<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>): {
    below: Part[];
    schema: z.core.$ZodType;
}[];
export declare function otherVersionIssue(about: string, schema: z.core.$ZodType, property: string | undefined): import("./issue.ts").Issue<never> | undefined;
export {};
