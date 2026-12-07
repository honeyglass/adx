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
import { existingBrand } from '../core/index.ts';
import type { Existing } from '../core/index.ts';

type Maybe<T> = T | Promise<T>;

/** The function as a method, so the one of every typed existing() fits it without a cast. */
type ExistingSource = {
  source(input: Readonly<Record<string, unknown>>): Maybe<readonly string[]>;
};

const sources = new WeakMap<object, ExistingSource>();

class ExistingNames<I> implements Existing<I> {
  declare readonly [existingBrand]: (input: Partial<I>) => Maybe<string[]>;
}

/** For a new name: answers the names that already exist. It refuses nothing. */
export function existing<I>(source: (input: Partial<I>) => Maybe<string[]>): Existing<I> {
  const made = new ExistingNames<I>();
  sources.set(made, { source });
  return made;
}

/** @returns what answers the names of an existing(), or undefined for any other value */
export const existingOf = (value: object) => sources.get(value);
