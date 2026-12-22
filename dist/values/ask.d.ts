import type { AnyList, PossibleValue, Sourced } from '#core';
export type Asked = 
/** `afterHold`: a source of the author answered them after a request of the call was held back. */
{
    kind: 'values';
    values: readonly PossibleValue[];
    afterHold: boolean;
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
 * `refused` for a source that refuses by itself, `held` for one adx cannot ask, since a request of
 * the call was held back. asked() itself is one: it answers neither, and throws both.
 */
export type Asker = (...question: Parameters<typeof asked>) => Promise<Asked | {
    kind: 'refused';
} | {
    kind: 'held';
}>;
/**
 * The one place where adx runs a source.
 *
 * An answer that is no list, no requires() and no refuse(), one of an existing() that is no list, a
 * list with a value or an existing name of another shape, a requires() that names a field the
 * command does not take, and a requires() of a field the source got, are bugs of the tool: adx
 * refuses them as DECLARATION, never lets the call through. The refusal a refuse() answers is
 * thrown with the issues its author gave. The fields the command takes, its own and the global
 * ones it uses, are the allow-list of requires(): a tool without types may name any text, such as
 * '' or a typo.
 *
 * While a refusal is answered, and once a request of the call was held back, a source that runs
 * counts only for a requires(), which names fields and no values. Any other answer and any error
 * of it is dropped, also where it sent no request: it may have caught the hold, have called a
 * command that was held back, or share the request of another source, and answer a list no server
 * gave. The values of an enum without a source in `values` are read from the schema, with no code
 * of the author, so they count at any time.
 *
 * In a live call each answer and each error counts as it came, also after a command the source
 * called was held back; `afterHold` marks such values, since the refusal of that call names none.
 *
 * @param command - the command of the call, whose source of the field runs
 * @param field - the field whose source it is
 * @param input - the input of the call as far as it passed the schema and its lists
 * @returns the possible values, the fields it needs first, the existing names, or the list of its keys
 * @throws a bug refusal, DECLARATION, for an answer of no kind, a list with a value or an existing
 * name of another shape, an existing() that answers no list, a requires() of a field the command
 * does not take, or of a field it got; the refusal or the error of the source; and, in place of
 * both, the refusal of a request held back, while a refusal is answered and once the call held one
 * back
 */
export declare function asked(command: Sourced, field: string, input: Readonly<Record<string, unknown>>): Promise<Asked>;
