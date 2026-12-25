import type { PossibleValue, Step } from '#core';
export declare function namesIn(value: string): string[];
export declare function namesOf(names: readonly string[], fields: readonly PossibleValue[], call: {
    command: string;
    lists: Step | undefined;
}): {
    names: readonly string[];
    issues: import("#core").Issue<"fields">[];
};
export declare function picked(result: unknown, names: readonly string[]): unknown;
export declare function pickedItems(listing: unknown, names: readonly string[]): unknown;
export declare const itemsOf: (listing: unknown) => unknown[];
