import type { Issue } from './issue.ts';
import type { Answer, AnswerIssue } from './answer.schema.ts';
import type { Refused } from './refused.ts';
import type { ResolvedStep } from './step.ts';
/**
 * Each step the issue holds is written for the person. Only a call writes a step to a command, or
 * to `schema` by a name it checks.
 *
 * @param issue - an issue of a refusal
 * @returns its code, its path with dots, its message, hint and values, and its steps
 * @throws a bug refusal, DECLARATION, for a step to a command or to `schema` by a name a call
 * checks, which only a call writes, and for a value no maker of a step made; INTERNAL_ERROR for a
 * step only adx makes, such as one to a call of adx's own, which no way writes where no tool
 * answers
 */
export declare function issueAnswer(issue: Issue): AnswerIssue<{
    description: string;
}>;
export type ExitCode = 0 | 1 | 2;
export declare function exitCodeOf(answer: Pick<Answer<unknown, unknown>, 'action'>): ExitCode;
/**
 * @param result - the result of the call; none is null
 * @param parts - the code of a dry run or a real run, what the call left, and the steps after it
 * @returns the answer of the success
 */
export declare function successAnswer<Output>(result: Output, parts?: {
    code?: 'PLANNED' | 'APPLIED';
    state?: string;
    next?: readonly ResolvedStep[];
}): Answer<Output, ResolvedStep>;
/**
 * @param refused - the refusal of a call
 * @param issues - its issues with their steps resolved, the refusal's own by default
 * @returns the answer of the refusal
 * @throws a bug refusal, DECLARATION, for a step of its own issues that only a call resolves, and
 * for a value no maker of a step made
 */
export declare function refusalAnswer(refused: Refused, issues?: readonly AnswerIssue<ResolvedStep>[]): Answer<never, ResolvedStep>;
