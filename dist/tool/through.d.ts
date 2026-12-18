import type { Answered, Run, Runner, Scene } from '#command';
import type { Surroundings } from '#core';
import type { ResolvedSpec } from './tool.ts';
type Call = {
    runner: Runner;
    input: unknown;
    run: Run;
};
/**
 * The answer of one call: the steps after a success, or a step for each issue of a refusal.
 *
 * A directory the call moved must be there before anything runs: a missing one is refused,
 * never replaced by another.
 *
 * A success gets the steps a list derives, the following page and the command for one item,
 * then the command's own `next`, then each `after` of the tool for it, in their order; a dry run
 * gets one step instead, the same call for real. An issue gets the steps it names, then those of
 * each `after` of the tool for its code, in their order. An issue with neither gets one step: an
 * INVALID_INPUT issue the schema it lies in, or that of the command; any other, at the cursor of a
 * list, the first page, else, at a field with a source or one item of it, the call that lists the
 * field's values. Each step is written out with the input of the call, each path as adx shows it,
 * so it carries the call's global fields, the directories it moved and the fields it carries.
 *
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
/**
 * The answer of one call inside the process, which checks the setup first, as call() does.
 *
 * @param spec - what the call reads of the tool
 * @param call - the command, and its input, which holds the options of adx as fields
 * @param around - the surroundings of the person, which the way into the tool hands in
 * @returns the answer, and for a bug the error for stderr; it never rejects
 */
export declare function called(spec: ResolvedSpec, call: {
    runner: Runner;
    input: Readonly<Record<string, unknown>>;
}, around: Surroundings): Promise<Answered>;
export {};
