import type { answerSchema } from './answer.schema.ts';
import type { Checked } from './command.schema.ts';
import type { Refused } from './refused.ts';
export interface Answer<O> extends Omit<Checked<ReturnType<typeof answerSchema>>, 'result'> {
    result: O | null;
}
export type ExitCode = 0 | 1 | 2;
export declare function exitCodeOf(answer: Pick<Answer<unknown>, 'action'>): ExitCode;
/**
 * @param result - the result of the call; none is null
 * @param parts - the code of a dry run or a real run, what the call left, and the steps after it
 * @returns the answer of the success
 */
export declare function successAnswer<Output>(result: Output, parts?: {
    code?: 'PLANNED' | 'APPLIED';
    state?: string;
    next?: Answer<Output>['next'];
}): Answer<Output>;
/**
 * @param refused - the refusal of a call
 * @param issues - its issues as the answer names them, the refusal's own by default
 * @returns the answer of the refusal
 */
export declare function refusalAnswer(refused: Refused, issues?: readonly import("./issue.ts").Issue<string>[]): Answer<never>;
