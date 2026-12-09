/**
 * The command words of a call, walked through the command table of its tool.
 *
 * Routed, route: the command the words name with the tokens after them, a group they end at,
 * or the word the table does not hold.
 * listed: the answer of a group called alone: every command below it.
 * commandsIn: every command below a table, with its words and what it does.
 * unchangedBy: the refusal of a root's option on a call whose answer no directory changes.
 * rootValues, commandWords: the one reading of the words before a command, which `schema` shares.
 *
 * Command words come first, options after. An option before the command words is refused, and
 * reading goes on, so the answer also names the mistakes after it. The option of a root takes
 * the word after it as its value, as on a command, so a directory is never read as a command word.
 * The tool called alone takes the options of its roots, since its first steps read the directories.
 * A group called alone answers the same in every directory, so such an option changes nothing there
 * and is refused as unknown (rule 15). A refusal holds the directories the options of the call named,
 * read as the tool alone reads them, so the tool can carry them into a step to the tool alone.
 *
 * @example const routed = route(spec.commands, tokens, spec.name, ['home']);
 */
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
    description: string;
}[];
