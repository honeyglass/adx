/**
 * What a source answers as a list, checked against the shape of its entries.
 *
 * possibleValues: the list when each entry is a possible value, else where it is none.
 * existingNames: the same for the names of an existing(), each a text.
 *
 * A source is code of an author, and a tool without types answers any value, so each entry is
 * checked where the source runs: a possible value has `value`, a text, and at most `description`,
 * a text, and an existing name is a text. Any other key or type is refused, so no value under
 * another key reaches a listing answer or an issue; the refusal names the key.
 *
 * @example const listed = possibleValues(answer);
 */
import { z } from 'zod';
import { checkedBy, isRecord, PossibleValue } from '#core';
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
export function possibleValues(
  answer: readonly unknown[],
): { values: readonly PossibleValue[] } | { failure: Failure } {
  const schema = z.array(PossibleValue);
  const parsed = schema.safeParse(answer);
  if (parsed.success === false) {
    const [failure] = checkedBy(schema, answer, 'a possible value').failures;
    return { failure };
  }
  const values = parsed.data.map((entry, index) => {
    const given = answer[index];
    const keys = isRecord(given) ? Object.keys(given) : [];
    // the first object sets the order of the keys, the second their values
    return { ...Object.fromEntries(keys.map(key => [key, undefined])), ...entry };
  });
  return { values };
}

/**
 * @param answer - a list the source of an existing() answered
 * @returns the names of the list when each entry is a text, else the first failure of the check
 */
export function existingNames(
  answer: readonly unknown[],
): { names: readonly string[] } | { failure: Failure } {
  const schema = z.array(z.string());
  const parsed = schema.safeParse(answer);
  if (parsed.success) return { names: parsed.data };
  const [failure] = checkedBy(schema, answer, 'an existing name').failures;
  return { failure };
}
