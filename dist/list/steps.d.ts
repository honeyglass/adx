import type { Step, Target } from '#core';
export type Call = {
    target: Target;
    given: Readonly<Record<string, unknown>>;
    fields: readonly string[] | undefined;
    key: string | undefined;
};
export type Detail = {
    target: Target;
    field: string;
};
export declare function listSteps(listing: unknown, call: Call, detail: Detail | undefined): Step[];
export declare const firstPage: (call: Call) => import("#core").CommandStep<unknown, string, never>;
