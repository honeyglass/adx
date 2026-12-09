/**
 * The answer of an option given without its value: the option, and what it lists (rule 13).
 *
 * listedAnswer: the values it takes, or the names that already exist, with their text.
 *
 * --fields alone and the option of a field with a source answer alike, so an agent reads both
 * the same way.
 *
 * @example return listedAnswer('lang', { values: [{ value: 'en' }, { value: 'de' }] });
 */
import type { PossibleValue } from '#core';
import type { Answered } from './answered.ts';
/**
 * @param option - the option without its dashes, such as home-town
 * @param listed - the values the option takes, or the names that already exist
 * @returns the answer, and its text: the option, then the values on one line, each line break
 * in a value escaped
 */
export declare function listedAnswer(option: string, listed: {
    values: readonly PossibleValue[];
} | {
    existing: readonly string[];
}): Answered;
