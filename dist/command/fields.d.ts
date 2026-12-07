import type { PossibleValue } from '../core/index.ts';
/**
 * @param value - the value of --fields, names joined by commas
 * @param fields - the fields of the answer
 * @param call - the words of the command, and the call that lists the fields
 * @returns the names, and a NOT_IN_LIST issue for each name no field has
 */
export declare function namesOf(value: string, fields: readonly PossibleValue[], call: {
    command: string;
    lists: string;
}): {
    names: string[];
    issues: import("../core/issue.ts").Issue<"fields">[];
};
/** @returns the answer with only the named fields; a value that is no object stays as it is */
export declare function picked(result: unknown, names: readonly string[]): unknown;
/** @returns the page with each item cut to the named fields; a value that is no page stays */
export declare function pickedItems(listing: unknown, names: readonly string[]): unknown;
/** @returns the items of a page, or none for a value that is no page */
export declare const itemsOf: (listing: unknown) => unknown[];
