import type { PossibleValue, Step } from '#core';
/**
 * @param value - the value of --fields, names joined by commas
 * @returns the names, each trimmed, without the empty ones
 */
export declare function namesIn(value: string): string[];
/**
 * @param names - the names the caller gave
 * @param fields - the fields of the answer
 * @param call - the words of the command, and the step to the call that lists the fields, none
 * while no tool lists the command
 * @returns the names, and a NOT_IN_LIST issue for each name no field has, with the fields as its
 * values, as far as withValues() names a list
 */
export declare function namesOf(names: readonly string[], fields: readonly PossibleValue[], call: {
    command: string;
    lists: Step | undefined;
}): {
    names: readonly string[];
    issues: import("#core").Issue<"fields">[];
};
/** @returns the answer with only the named fields; a value that is no object stays as it is */
export declare function picked(result: unknown, names: readonly string[]): unknown;
/** @returns the page with each item cut to the named fields; a value that is no page stays */
export declare function pickedItems(listing: unknown, names: readonly string[]): unknown;
/** @returns the items of a page, or none for a value that is no page */
export declare const itemsOf: (listing: unknown) => unknown[];
