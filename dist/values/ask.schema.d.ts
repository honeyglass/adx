import { PossibleValue } from '#core';
import type { Failure } from '#core';
export declare function possibleValues(answer: readonly unknown[]): {
    values: readonly PossibleValue[];
} | {
    failure: Failure;
};
export declare function existingNames(answer: readonly unknown[]): {
    names: readonly string[];
} | {
    failure: Failure;
};
