import type { Code, Issue, Program } from '#core';
export type Given = {
    [Key in 'label' | 'paths' | 'timeout' | 'bytes' | 'codes']?: unknown;
};
export type Declared = {
    name: string;
    label: string;
    paths: readonly string[];
    timeout: number;
    bytes: number;
    codes: {
        [Key in 'missing' | 'failed' | 'timeout']: Code | undefined;
    };
    given: Given;
};
export declare function made(program: object, name: string, given: Given): void;
export declare const isProgram: (value: object) => value is Program;
export declare const declaredOf: (program: object) => Declared | undefined;
export declare function setupIssuesOf(program: object): Issue[];
export declare const shownOf: ({ name, label, paths, timeout, bytes }: Declared) => {
    program: string;
    label: string;
    paths: readonly string[];
    timeout: number;
    bytes: number;
};
