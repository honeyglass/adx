import type { Code, Issue, Program } from '../core/index.ts';
/** Every part a tool gives, read as given, so the start refuses one that is missing or wrong. */
export type Given = {
    [K in 'as' | 'paths' | 'seconds' | 'bytes' | 'missing' | 'failed' | 'timeout']?: unknown;
};
/** `seconds` and `bytes` are 0 and the codes undefined for a part the start refuses. */
export type Declared = {
    name: string;
    as: string;
    paths: readonly string[];
    seconds: number;
    bytes: number;
    missing: Code | undefined;
    failed: Code | undefined;
    timeout: Code | undefined;
    given: Given;
};
/** Keeps what a program is beside it, so the program has the members its declaration names. */
export declare function made(program: object, name: string, given: Given): void;
/** @returns whether program() made the value */
export declare const isProgram: (value: object) => value is Program;
/** @returns what the program is, or undefined for a value program() did not make */
export declare const declaredOf: (program: object) => Declared | undefined;
/**
 * @param program - a program the tool lists, or runs
 * @returns one DECLARATION issue per part that is missing or has not its form
 */
export declare function setupIssuesOf(program: object): Issue[];
/** @returns what `schema` lists of the program */
export declare const shownOf: ({ name, as, paths, seconds, bytes }: Declared) => {
    program: string;
    as: string;
    paths: readonly string[];
    seconds: number;
    bytes: number;
};
