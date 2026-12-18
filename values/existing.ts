/**
 * The source of a new name: it answers the names that already exist, and refuses none of them.
 *
 * existing, existingOf: the source, and the function that answers the existing names.
 *
 * Whether a name may be written over is the write's to decide, not the source's: the write
 * refuses a file that exists unless the call gives --replace.
 *
 * @example values: { name: existing(friendNames) },
 */
import { existingBrand } from '#core';
import type { Existing } from '#core';

type Maybe<Value> = Value | Promise<Value>;

/** The function as a method, so the one of every typed existing() fits it without a cast. */
type ExistingSource = {
  source(input: Readonly<Record<string, unknown>>): Maybe<readonly string[]>;
};

const sources = new WeakMap<object, ExistingSource>();

class ExistingNames<Fields> implements Existing<Fields> {
  declare readonly [existingBrand]: (input: Partial<Fields>) => Maybe<string[]>;
}

/** For a new name: answers the names that already exist. It refuses nothing. */
export function existing<Fields>(
  source: (input: Partial<Fields>) => Maybe<string[]>,
): Existing<Fields> {
  const made = new ExistingNames<Fields>();
  sources.set(made, { source });
  return made;
}

/** @returns what answers the names of an existing(), or undefined for any other value */
export const existingOf = (value: object) => sources.get(value);
