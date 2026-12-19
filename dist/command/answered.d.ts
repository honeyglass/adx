import type { Answer, Issue, ResolvedStep } from '#core';
/**
 * `answer` holds each step resolved, which the way the answer leaves through writes in its form.
 * `ran` is set on a success of a command: its whole result, and the input its handler got.
 * `err` is what stderr gets, the error chain of a refusal with action bug.
 */
export type Answered = {
    answer: Answer<unknown, ResolvedStep>;
    text?: (result: unknown) => string;
    ran?: {
        result: unknown;
        input: unknown;
    };
    err?: string;
};
/** @param issues - adx's own issues of one call, at least one */
export declare function refused(issues: readonly [Issue, ...Issue[]]): Answered;
