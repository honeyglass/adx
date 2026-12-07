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
import { oneLine } from '../core/index.ts';
import type { PossibleValue } from '../core/index.ts';
import type { Answered } from './answered.ts';

/** Two spaces after the longer of the two labels, so both values start in one column. */
const GAP = 2;

/**
 * @param option - the option without its dashes, such as home-town
 * @param listed - the values the option takes, or the names that already exist
 * @returns the answer, and its text: the option, then the values on one line, each line break
 * in a value escaped
 */
export function listedAnswer(
  option: string,
  listed: { values: readonly PossibleValue[] } | { existing: readonly string[] },
): Answered {
  const [label, words] =
    'values' in listed
      ? ['values', listed.values.map(({ value }) => value)]
      : ['existing', listed.existing];
  const width = Math.max('option'.length, label.length) + GAP;
  return {
    answer: { ok: true, result: { option, ...listed } },
    text: () =>
      `${'option'.padEnd(width)}${option}\n${label.padEnd(width)}${oneLine(words.join(', '))}\n`,
  };
}
