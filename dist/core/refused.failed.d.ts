import type { Answer, AnswerIssue } from './answer.schema.ts';
import { Refused } from './refused.ts';
import type { ResolvedStep } from './step.ts';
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
 * @returns the answer, its steps resolved, and for a bug the error chain as text for stderr
 */
export declare function answerOfError(error: unknown): {
    answer: Answer<never, ResolvedStep>;
    err: string;
};
/**
 * An issue holds a step that only a call resolves, or a value no maker of a step made, where no
 * call resolves it, such as in the refusal of a command no tool lists: resolving the issue refuses
 * with a DECLARATION, which the answer carries instead. Its issue holds no step, so it resolves,
 * and no caller sees a throw.
 *
 * @param refused - a refusal of adx
 * @param issues - its issues with their steps resolved, the refusal's own by default
 * @returns the answer, its steps resolved, and for a bug the error chain as text for stderr
 */
export declare function answerOfRefused(refused: Refused, issues?: readonly AnswerIssue<ResolvedStep>[]): {
    answer: Answer<never, ResolvedStep>;
    err: string;
};
/**
 * Each way writes its answer here as it leaves, in the order of its keys, so the answer of every
 * way holds the same steps, each in the form of that way. A step the writer answers undefined for
 * has no form on that way and is left out. A writer that refuses a step is a bug of the tool: the
 * call answers that refusal, with the state the answer held, so a step that cannot be written
 * never hides what the call changed, and stderr gets its chain after the err handed in.
 *
 * @param answered - the answer with its steps resolved, and what stderr gets so far
 * @param write - the writer of the way: one resolved step in its form, or undefined to leave it out
 * @returns the answer with each step written, and what stderr gets
 * @throws any error of the writer that is no refusal of adx, as it came
 */
export declare function writtenAnswer<Output, Next>(answered: {
    answer: Answer<Output, ResolvedStep>;
    err?: string;
}, write: (step: ResolvedStep) => Next | undefined): {
    answer: Answer<Output, Next>;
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
