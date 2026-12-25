import { z } from 'zod';
import { checkedBy, isRecord, PossibleValue } from '#core';
import type { Failure } from '#core';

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
    return { ...Object.fromEntries(keys.map(key => [key, undefined])), ...entry };
  });
  return { values };
}

export function existingNames(
  answer: readonly unknown[],
): { names: readonly string[] } | { failure: Failure } {
  const schema = z.array(z.string());
  const parsed = schema.safeParse(answer);
  if (parsed.success) return { names: parsed.data };
  const [failure] = checkedBy(schema, answer, 'an existing name').failures;
  return { failure };
}
