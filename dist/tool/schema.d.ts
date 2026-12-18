import type { Answered, Runner } from '#command';
import type { Token } from '#core';
import type { ResolvedSpec } from './tool.ts';
/** In the order of the guide's list of adx's codes: those of action fix, then ask, retry, bug. */
export declare const ADX_CODES: import("#core").Code[];
/**
 * The words are read as `route` reads them, so the value of a root option is no word.
 *
 * @returns whether the first word of the call is `schema`
 */
export declare const namesSchema: (spec: ResolvedSpec, tokens: readonly Token[]) => boolean;
/**
 * The answer of `schema`, of `schema <command>` and of `schema <name>`.
 *
 * `schema` alone names the tool as the start answer does, every command with its input, the
 * schemas, the options adx gives each kind of command, the roots with what each holds, its default
 * location, its variable and option, the remotes by name and their variables, never their values,
 * the programs with the words, the paths and the limits of each, the stored kinds with the version
 * each is written in, what each action asks the caller, adx's own codes followed by every other
 * code made in the process, and the limits a call meets. `schema <command>` shows the input as
 * JSON Schema with what --help shows, and of a list its listing: its key, the fields of its outline
 * and its page size, then the schema of its whole answer, with the result whole or as --fields may
 * cut it, not the answers of an option alone or of --help; `schema <name>` shows the schema of that
 * name.
 *
 * @param spec - what the call reads of the tool
 * @param tokens - every token of the call
 * @returns the answer of `schema`, or the refusal of an option or of a name it does not know
 */
export declare function schemaAnswer(spec: ResolvedSpec, tokens: readonly Token[]): Answered;
/**
 * Where a schema and a group share a word, the word names the schema, since a group has no schema
 * of its own and each of its commands has more words.
 *
 * @param spec - what the call reads of the tool
 * @param name - a schema, or a command by its words, such as `profile set`
 * @returns the schema or the command, or undefined for a name `schema` does not know
 */
export declare function schemaTargetOf(spec: ResolvedSpec, name: string): {
    schema: import("zod").ZodType<unknown, unknown, import("zod/v4/core").$ZodTypeInternals<unknown, unknown>>;
    runner?: undefined;
} | {
    runner: Runner;
    schema?: undefined;
} | undefined;
/**
 * The start answer and `schema` alone both begin with these, from this one function, so the two
 * never differ.
 *
 * @param spec - what the call reads of the tool
 * @returns the name, the version, what the tool does, and the name of the skill or null
 */
export declare const infoOf: (spec: ResolvedSpec) => {
    name: string;
    version: string;
    description: string;
    skill: string | null;
};
/** @returns whether `schema` of the tool shows the name, for a step to it */
export declare const knows: (spec: ResolvedSpec) => (name: string) => boolean;
/**
 * --help as JSON answers what `schema <command>` answers, from the same function, so the two never
 * differ; at a terminal it prints the help text instead.
 *
 * @param runner - the command the call names
 * @returns the answer of --help
 */
export declare function helpAnswer(runner: Runner): Answered;
