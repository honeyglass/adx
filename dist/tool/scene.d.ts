import type { Scene } from '../command/index.ts';
import type { Issue, Surroundings } from '../core/index.ts';
import type { Shell } from './tool.ts';
/**
 * @param shell - what the call reads of the tool
 * @param scene - the variables, the seed and the working directory the test names
 * @param work - the call in these surroundings
 * @returns what the work answers; its error is thrown again once the folders are removed
 * @throws a refusal SCHEMA at `seed` for a seed of a root the tool does not have, of a root at a
 * fixed path, and of a root that follows a working directory the test names, before a folder is
 * made
 */
export declare function inScratch<T>(shell: Shell, scene: Scene & {
    cwd?: string;
}, work: (around: Surroundings) => Promise<T>): Promise<T>;
/**
 * An allow-list: the names of the tool's roots. A seed under any other name would fill no folder,
 * so a file a probe needs would be missing without a word.
 *
 * @param seed - the folder of each root, by the name of the root
 * @param roots - the names of the tool's roots
 * @returns one SCHEMA issue at `seed` per name that is no root of the tool
 */
export declare function seedIssues(seed: {
    readonly [root: string]: string | undefined;
}, roots: readonly string[]): Issue<string>[];
