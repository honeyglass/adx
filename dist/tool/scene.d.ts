import type { Scene } from '../command/index.ts';
import type { Issue, Program, Surroundings } from '../core/index.ts';
import type { Shell } from './tool.ts';
/**
 * @param shell - what the call reads of the tool
 * @param scene - the variables, the seed, the working directory and the programs the test names
 * @param work - the call in these surroundings
 * @returns what the work answers; its error is thrown again once the directories are removed
 * @throws a refusal INVALID_INPUT at `seed` for a seed of a root the tool does not have, before a
 * directory is made, and for one whose directory lies outside the scratch directory, before a seed is copied
 */
export declare function inScratch<T>(shell: Shell, scene: Scene & {
    cwd?: string;
    programs?: readonly Program[];
}, work: (around: Surroundings) => Promise<T>): Promise<T>;
/**
 * An allow-list: the names of the tool's roots. A seed under any other name would fill no directory,
 * so a file a probe needs would be missing without a word.
 *
 * @param seed - the directory of each root, by the name of the root
 * @param roots - the names of the tool's roots
 * @returns one INVALID_INPUT issue at `seed` per name that is no root of the tool
 */
export declare function seedIssues(seed: {
    readonly [root: string]: string | undefined;
}, roots: readonly string[]): Issue<string>[];
