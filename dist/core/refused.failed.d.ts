import type { AnswerIssue } from './answer.ts';
import { Refused } from './refused.ts';
/**
 * @param state - what the failed call left, as whole sentences on one line
 * @param cause - the error, kept whole as the cause
 * @returns the refusal to throw
 * @throws a bug RefusalError when the state holds a line break or another unsafe character
 */
export declare function failed(state: string, cause: unknown): Refused;
/**
 * main(), Command.invoke and called answer every error through it, so all give the same answer.
 *
 * @param error - any thrown value
 * @returns the answer, and for a bug the error chain as text for stderr
 */
export declare function answerOfError(error: unknown): {
    answer: import("./answer.ts").Answer<never>;
    err: string;
};
/**
 * An issue holds a step that only a call writes, or a value no maker of a step made, where no call
 * writes it, such as in the refusal of a command no tool lists: writing the issue refuses with a
 * DECLARATION, which the answer carries instead. Its issue holds no step, so it writes, and no
 * caller sees a throw.
 *
 * @param refused - a refusal of adx
 * @param issues - its issues as the answer writes them, the refusal's own by default
 * @returns the answer, and for a bug the error chain as text for stderr
 */
export declare function answerOfRefused(refused: Refused, issues?: readonly AnswerIssue[]): {
    answer: import("./answer.ts").Answer<never>;
    err: string;
};
/**
 * @param said - the message adx says the error with, its path relative to its root
 * @param system - the syscall and code of the system error
 * @param original - the error that held it, kept whole apart from the cause
 * @returns the cause of the refusal: an error with that message, syscall and code, and no path
 */
export declare function saidAnew(said: string, system: {
    syscall: string;
    code: string;
}, original: object): Error & {
    syscall: string;
    code: string;
};
/**
 * @param error - any thrown value
 * @param state - what the call left; without it, a refusal's own state
 * @returns the refusal of adx for it, of a kind an answer names as its action
 */
export declare function refusedOf(error: unknown, state?: string): Refused;
