import type { Issue, Token } from '../core/index.ts';
import type { Answered } from './answered.ts';
import type { Runner } from './runner.ts';
import type { Table } from './table.ts';
/** `folders` holds the folder each root option of the tool called alone gave, by its root. */
export type Routed = {
    found: 'command';
    runner: Runner;
    rest: readonly Token[];
    before: Issue[];
} | {
    found: 'group';
    words: string[];
    table: Table;
    folders: Record<string, string>;
} | {
    found: 'nothing';
    issues: Issue[];
};
/**
 * @param root - the command table of the tool
 * @param tokens - every token of the call
 * @param tool - the name of the tool, the first word of every command it names
 * @param roots - the option of each root a call can move, without its dashes
 * @returns the command with the tokens after it and the issues before it, the group the words
 * end at, or the issues when there is no command; such a list holds at least one
 */
export declare function route(root: Table, tokens: readonly Token[], tool: string, roots: readonly string[]): Routed;
/**
 * @param option - the option, without its dashes
 * @param raw - the option as the call wrote it
 * @param place - the call whose answer no folder changes, such as `hello friends`
 * @returns UNKNOWN_OPTION for the option of a root on that call, which says to leave it out
 */
export declare const unchangedBy: (option: string, raw: string, place: string) => Issue<string>;
/**
 * @param table - the table of the group, the whole table for the tool alone
 * @param words - the words of the group, the tool's name first
 * @returns every command below the group, each with its words and what it does
 */
export declare function listed(table: Table, words: readonly string[]): Answered;
/**
 * @param table - the table of a group, or of the tool
 * @param words - the words before the table's own
 * @returns each command below it, in the order of the table
 */
export declare function commandsIn(table: Table, words: readonly string[]): {
    command: string;
    does: string;
}[];
