import type { Issue } from './issue.ts';
/**
 * @param error - any thrown value that is no refusal
 * @param about - what failed, such as the request `GET /apps`, which the message names first
 * @param after - what the message ends with, after its fixed parts, such as the seconds
 * @returns the issue of the first known error of its chain, or INTERNAL_ERROR with action bug
 */
export declare function issueOf(error: unknown, about?: string, after?: string): Issue<never>;
/** A system error on a path, as Node raises it: the call, the path it took, and the code. */
export type PathError = {
    syscall: string;
    path: string;
    code: string;
};
/**
 * @param error - any thrown value, such as a refusal that keeps a system error as its cause
 * @returns the first system error on a path along its chain, or undefined
 */
export declare const pathErrorOf: (error: unknown) => PathError | undefined;
