import type { Issue } from './issue.ts';
import type { answerSchema } from './answer.schema.ts';
import type { Checked } from './command.schema.ts';
import type { Refused } from './refused.ts';
export interface Answer<Output> extends Omit<Checked<ReturnType<typeof answerSchema>>, 'result'> {
    result: Output | null;
}
/** One issue of a refusal, as the answer writes it. */
export type AnswerIssue = Answer<unknown>['issues'][number];
/** One step of an answer, in its next or in the next of an issue. */
export type NextStep = Answer<unknown>['next'][number];
/**
 * Without the steps, each step the issue holds is written as it stands: a step for the person, or
 * one to a call of adx's own. Only a call writes the line of a step to a command or to `schema`.
 *
 * @param issue - an issue of a refusal
 * @param next - its steps as the answer writes them, written out for the call
 * @returns its code, its path with dots, its message and hint, and its steps
 * @throws a bug refusal, DECLARATION, without the steps, for a step whose line only a call writes,
 * and for a value no maker of a step made
 */
export declare function issueAnswer(issue: Issue, next?: AnswerIssue['next']): AnswerIssue;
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
 * @param issues - its issues as the answer writes them, the refusal's own by default
 * @returns the answer of the refusal
 */
export declare function refusalAnswer(refused: Refused, issues?: readonly AnswerIssue[]): Answer<never>;
