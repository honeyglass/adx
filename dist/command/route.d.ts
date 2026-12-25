import type { Issue, Token } from '#core';
import type { Answered } from './answered.ts';
import type { Runner } from './runner.ts';
import type { Table } from './table.ts';
export type Routed = {
    found: 'command';
    runner: Runner;
    rest: readonly Token[];
    before: Issue[];
} | {
    found: 'group';
    words: string[];
    table: Table;
    directories: Record<string, string>;
} | {
    found: 'nothing';
    issues: Issue[];
    directories: Record<string, string> | undefined;
};
export declare function route(root: Table, tokens: readonly Token[], tool: string, roots: readonly string[]): Routed;
export declare function rootValues(tokens: readonly Token[], roots: readonly string[]): Set<number>;
export declare const commandWords: (tokens: readonly Token[], roots: readonly string[]) => string[];
export declare function unchangedBy(token: Exclude<Token, {
    kind: 'positional';
}>, after: Token | undefined, place: string): Issue<string>;
export declare function listed(table: Table, call: readonly string[]): Answered;
export declare function commandsIn(table: Table, call: readonly string[]): {
    command: string;
    description: string;
}[];
