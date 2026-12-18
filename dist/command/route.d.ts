import type { Issue, Token } from '#core';
import type { Answered } from './answered.ts';
import type { Runner } from './runner.ts';
import type { Table } from './table.ts';
/**
 * `directories` holds the directory each root option of the call gave, by its root; a refusal holds
 * none when such an option came twice or without a value, since the call then names no directory.
 */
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
 * The one reading of the words before a command: the option of a root without `=` takes the
 * word after it as its value, so that word is no command word.
 *
 * @param tokens - every token of the call
 * @param roots - the option of each root a call can move, without its dashes
 * @returns the index of each token that is the value of a root option
 */
export declare function rootValues(tokens: readonly Token[], roots: readonly string[]): Set<number>;
/**
 * @param tokens - every token of the call
 * @param roots - the option of each root a call can move, without its dashes
 * @returns the command words of the call, in their order, without the values of root options
 */
export declare const commandWords: (tokens: readonly Token[], roots: readonly string[]) => string[];
/**
 * One issue per option, each naming its value, as a command answers an option it does not take.
 *
 * @param token - the option of a root, as the call wrote it
 * @param after - the word it took as its value, if any
 * @param place - the call whose answer no directory changes, such as `hello friends`
 * @returns UNKNOWN_OPTION for the option of a root on that call, which says to leave it out
 */
export declare function unchangedBy(token: Exclude<Token, {
    kind: 'positional';
}>, after: Token | undefined, place: string): Issue<string>;
/**
 * @param table - the table of the group, the whole table for the tool alone
 * @param call - the words of the call of the group, the tool first
 * @returns every command below the group, each with its words and what it does
 */
export declare function listed(table: Table, call: readonly string[]): Answered;
/**
 * @param table - the table of a group, or of the tool
 * @param call - the words of the call of the table, the tool first
 * @returns each command below it, with the words of its call and what it does, in the order of
 * the table
 */
export declare function commandsIn(table: Table, call: readonly string[]): {
    command: string;
    description: string;
}[];
