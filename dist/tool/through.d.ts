import type { Answered, Run, Runner } from '#command';
import type { Answer, ResolvedStep, Surroundings } from '#core';
import type { ResolvedSpec } from './tool.ts';
type Call = {
    runner: Runner;
    input: unknown;
    run: Run;
};
export declare function through(spec: ResolvedSpec, call: Call, around: Surroundings): Promise<Answered>;
export declare function called<Next>(spec: ResolvedSpec, call: {
    runner: Runner;
    input: unknown;
}, around: Surroundings, write: (step: ResolvedStep) => Next | undefined): Promise<{
    answer: Answer<unknown, Next>;
    err: string;
}>;
export {};
