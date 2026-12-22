import { PossibleValue } from '#core';
import type { Failure } from '#core';
/**
 * The values come back as the schema parsed them, so adx writes what it checked and nothing else
 * an entry would write of itself, such as one with a toJSON(). The keys of each keep the order
 * its source wrote them in.
 *
 * @param answer - a list a source answered
 * @returns the values of the list when each entry is a possible value, else the first failure of
 * the check
 */
export declare function possibleValues(answer: readonly unknown[]): {
    values: readonly PossibleValue[];
} | {
    failure: Failure;
};
/**
 * @param answer - a list the source of an existing() answered
 * @returns the names of the list when each entry is a text, else the first failure of the check
 */
export declare function existingNames(answer: readonly unknown[]): {
    names: readonly string[];
} | {
    failure: Failure;
};
