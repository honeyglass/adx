import type { Answer, AnswerIssue } from './answer.schema.ts';
import { Refused } from './refused.ts';
import type { ResolvedStep } from './step.ts';
export declare function failed(state: string, cause: unknown): Refused;
export declare function answerOfError(error: unknown): {
    answer: Answer<never, ResolvedStep>;
    err: string;
};
export declare function answerOfRefused(refused: Refused, issues?: readonly AnswerIssue<ResolvedStep>[]): {
    answer: Answer<never, ResolvedStep>;
    err: string;
};
export declare function writtenAnswer<Output, Next>(answered: {
    answer: Answer<Output, ResolvedStep>;
    err?: string;
}, write: (step: ResolvedStep) => Next | undefined): {
    answer: Answer<Output, Next>;
    err: string;
};
export declare function saidAnew(said: string, system: {
    syscall: string;
    code: string;
}, original: object): Error & {
    syscall: string;
    code: string;
};
export declare function refusedOf(error: unknown, state?: string): Refused;
