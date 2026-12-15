import type { answerSchema } from './answer.schema.ts';
import type { Checked } from './command.schema.ts';
import type { Refused } from './refused.ts';
export interface Answer<O> extends Omit<Checked<ReturnType<typeof answerSchema>>, 'result'> {
    result?: O;
}
export type ExitCode = 0 | 1 | 2;
export declare function exitCodeOf(answer: Answer<unknown>): ExitCode;
/**
 * @param refused - the refusal of a call
 * @param issues - its issues as the answer names them, the refusal's own by default
 * @returns the answer of the refusal
 */
export declare function refusalAnswer(refused: Refused, issues?: readonly import("./issue.ts").Issue<string>[]): Answer<never>;
