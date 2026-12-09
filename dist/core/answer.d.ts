import type { Action } from './answer.action.ts';
import type { Refused } from './refused.ts';
export interface Answer<O> {
    ok: boolean;
    applied?: boolean;
    action?: Action;
    state?: string;
    result?: O;
    next?: {
        description: string;
        command?: string;
        requires?: string[];
    }[];
    issues?: {
        code: string;
        path?: string;
        message: string;
        hint: string;
        command?: string;
    }[];
}
export type ExitCode = 0 | 1 | 2;
export declare function exitCodeOf(answer: Answer<unknown>): ExitCode;
/**
 * @param refused - the refusal of a call
 * @param issues - its issues as the answer names them, the refusal's own by default
 * @returns the answer of the refusal
 */
export declare function refusalAnswer(refused: Refused, issues?: readonly import("./issue.ts").Issue<string>[]): Answer<never>;
