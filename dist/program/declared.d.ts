import type { Code, Issue, Program } from '../core/index.ts';
/** Every part a tool gives, read as given, so the start refuses one that is missing or wrong. */
export type Given = {
    [K in 'label' | 'paths' | 'timeout' | 'bytes' | 'codes']?: unknown;
};
/** `timeout` and `bytes` are 0 and the codes undefined for a part the start refuses. */
export type Declared = {
    name: string;
    label: string;
    paths: readonly string[];
    timeout: number;
    bytes: number;
    codes: {
        [K in 'missing' | 'failed' | 'timeout']: Code | undefined;
    };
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
export declare const shownOf: ({ name, label, paths, timeout, bytes }: Declared) => {
    program: string;
    label: string;
    paths: readonly string[];
    timeout: number;
    bytes: number;
};
