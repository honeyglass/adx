import type { Issue } from '#core';
import type { Act, RootOption, Sources } from '#core';
import type { Runner, Through } from './runner.ts';
export type Table = {
    readonly [word: string]: object;
};
export declare const isWord: (key: string) => boolean;
export declare const isTable: (value: object) => value is Table;
export declare function placeAll(table: Table, tool: {
    name: string;
    through: Through;
    sources: Sources;
    roots: readonly RootOption[];
    act: Act;
}, words?: readonly string[]): void;
export declare function declarationIssues(table: Table): Issue[];
export declare function runnersIn(table: Table): Set<Runner>;
