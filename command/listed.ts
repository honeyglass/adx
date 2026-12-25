import { successAnswer } from '#core';
import type { PossibleValue } from '#core';
import type { Answered } from './answered.ts';
import { oneLine } from './escape.ts';
import { GAP } from './limits.ts';

export function listedAnswer(
  option: string,
  listed: { values: readonly PossibleValue[] } | { existing: readonly string[] },
): Answered {
  const [label, entries] =
    'values' in listed
      ? (['values', listed.values] as const)
      : (['existing', listed.existing.map(value => ({ value }))] as const);
  const words = entries.map(({ value }) => value);
  const width = Math.max('option'.length, label.length) + GAP;
  return {
    answer: successAnswer({ option, [label]: entries }),
    text: () =>
      `${'option'.padEnd(width)}${option}\n${label.padEnd(width)}${oneLine(words.join(', '))}\n`,
  };
}
