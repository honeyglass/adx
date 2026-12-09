import type { Answered, Run, Runner, Scene } from '#command';
import type { Surroundings } from '#core';
import type { ResolvedSpec } from './tool.ts';
type Call = {
    runner: Runner;
    input: unknown;
    run: Run;
};
/**
 * @param spec - what the call reads of the tool
 * @param call - the command, the input as its caller gave it, and what the run is asked for
 * @param around - the variables, directories and disk of the call
 * @returns the answer of the call
 * @throws any error that is no refusal of adx, as it came
 */
export declare function through(spec: ResolvedSpec, call: Call, around: Surroundings): Promise<Answered>;
/** @param call - the command, its input, its run, and the samples of the test that invokes it */
export declare function invoked(spec: ResolvedSpec, call: Call & {
    scene: Scene;
}): Promise<Answered>;
export {};
