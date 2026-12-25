import type { Answer, Issue, ResolvedStep } from '#core';
export type Answered = {
    answer: Answer<unknown, ResolvedStep>;
    text?: (result: unknown) => string;
    ran?: {
        result: unknown;
        input: unknown;
    };
    err?: string;
};
export declare function refused(issues: readonly [Issue, ...Issue[]]): Answered;
