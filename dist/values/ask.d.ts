import type { AnyList, Declared, PossibleValue } from '#core';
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
 * An answer that is neither a list of possible values nor requires(), and a requires() of a
 * field the source got, are bugs of the tool: adx refuses them as DECLARATION, never lets the
 * call through.
 *
 * @param field - the field whose source it is, for the message of a bug
 * @param source - the source of the field, if it has one
 * @param input - the input of the call as far as it passed the schema and its lists
 * @returns the possible values, the fields it needs first, the existing names, or the list of its keys
 * @throws a bug refusal, DECLARATION, for an answer of no kind, or a requires() of a field it got
 */
export declare function asked(field: string, source: Declared | undefined, input: Readonly<Record<string, unknown>>): Promise<Asked>;
