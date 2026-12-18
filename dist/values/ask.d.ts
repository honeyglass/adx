import type { AnyList, PossibleValue, Sourced } from '#core';
export type Asked = {
    kind: 'values';
    values: readonly PossibleValue[];
} | {
    kind: 'requires';
    fields: readonly string[];
} | {
    kind: 'existing';
    names: readonly string[];
} | {
    kind: 'list';
    list: AnyList;
} | {
    kind: 'none';
};
/**
 * The one place where adx runs a source.
 *
 * An answer that is neither a list of possible values nor requires(), a requires() that names a
 * field the command does not take, and a requires() of a field the source got, are bugs of the
 * tool: adx refuses them as DECLARATION, never lets the call through. The fields the command
 * takes, its own and the global ones it uses, are the allow-list of requires(): a tool without
 * types may name any text, such as '' or a typo.
 *
 * @param command - the command of the call, whose source of the field runs
 * @param field - the field whose source it is
 * @param input - the input of the call as far as it passed the schema and its lists
 * @returns the possible values, the fields it needs first, the existing names, or the list of its keys
 * @throws a bug refusal, DECLARATION, for an answer of no kind, a requires() of a field the command
 * does not take, or of a field it got
 */
export declare function asked(command: Sourced, field: string, input: Readonly<Record<string, unknown>>): Promise<Asked>;
