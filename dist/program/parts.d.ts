import type { Inside, RunDir, RunPart } from '#core';
/**
 * Nothing is checked here: the place is checked where its path is built, at the run.
 *
 * @param path - the place, relative to the directory of the run; without it, the directory itself
 * @returns the value that stands for the place in an argument or in a value of `env`
 */
export declare function runDir(): RunDir;
export declare function runDir<const Relative extends string>(path: Relative & Inside<Relative>): RunDir;
/**
 * The directory itself is only `runDir()`: an empty text names no place, as the port has it too.
 *
 * @param arg - one argument, or one value of `env`, as the handler gave it
 * @returns its parts; `empty` for a place made from an empty text; undefined when it is neither
 * a text nor a list of texts and places that runDir made, or when a text of it holds a NUL,
 * which no argument can hold
 */
export declare function partsOf(arg: unknown): RunPart[] | 'empty' | undefined;
/** @returns each text among the parts that is not empty */
export declare const textsOf: (parts: readonly RunPart[]) => string[];
/**
 * A place of the directory of a run is named by its name in the directory, as a message names it: the
 * place `profile` as `profile`, the directory itself as `.`.
 *
 * @returns each argument as one text
 */
export declare const shownArgs: (args: readonly (readonly RunPart[])[]) => string[];
