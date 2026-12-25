import type { Issue } from './issue.ts';
import type { Answer, AnswerIssue } from './answer.schema.ts';
import type { Refused } from './refused.ts';
import type { ResolvedStep } from './step.ts';
export declare function issueAnswer(issue: Issue): AnswerIssue<{
    description: string;
}>;
export type ExitCode = 0 | 1 | 2;
export declare function exitCodeOf(answer: Pick<Answer<unknown, unknown>, 'action'>): ExitCode;
export declare function successAnswer<Output>(result: Output, parts?: {
    code?: 'PLANNED' | 'APPLIED';
    state?: string;
    next?: readonly ResolvedStep[];
}): Answer<Output, ResolvedStep>;
export declare function refusalAnswer(refused: Refused, issues?: readonly AnswerIssue<ResolvedStep>[]): Answer<never, ResolvedStep>;
