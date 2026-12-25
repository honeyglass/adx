import type { Inside, RunDir, RunPart } from '#core';
export declare function runDir(): RunDir;
export declare function runDir<const Relative extends string>(path: Relative & Inside<Relative>): RunDir;
export declare function partsOf(arg: unknown): RunPart[] | 'empty' | undefined;
export declare const textsOf: (parts: readonly RunPart[]) => string[];
export declare const shownArgs: (args: readonly (readonly RunPart[])[]) => string[];
