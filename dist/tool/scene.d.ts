import type { Issue, Program, Samples, Surroundings } from '#core';
import type { ResolvedSpec } from './tool.ts';
export declare function inScratch<Returned>(spec: ResolvedSpec, samples: Samples & {
    cwd?: string;
    programs?: readonly Program[];
}, work: (around: Surroundings) => Promise<Returned>): Promise<Returned>;
export declare function seedIssues(seed: {
    readonly [root: string]: string | undefined;
}, roots: readonly string[]): Issue<string>[];
