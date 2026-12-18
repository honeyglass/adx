import type { PossibleValue } from '#core';
import type { Answered } from './answered.ts';
/**
 * @param option - the option without its dashes, such as home-town
 * @param listed - the values the option takes, or the names that already exist
 * @returns the answer, which holds each existing name as `{ value }`, as it holds a value, and
 * its text: the option, then the values on one line, each line break in a value escaped
 */
export declare function listedAnswer(option: string, listed: {
    values: readonly PossibleValue[];
} | {
    existing: readonly string[];
}): Answered;
