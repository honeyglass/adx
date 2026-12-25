import { existingBrand } from '#core';
import type { Existing, Maybe } from '#core';

type ExistingSource = {
  source(input: Readonly<Record<string, unknown>>): Maybe<readonly string[]>;
};

const sources = new WeakMap<object, ExistingSource>();

class ExistingNames<Fields> implements Existing<Fields> {
  declare readonly [existingBrand]: (input: Partial<Fields>) => Maybe<string[]>;
}

export function existing<Fields>(
  source: (input: Partial<Fields>) => Maybe<string[]>,
): Existing<Fields> {
  const made = new ExistingNames<Fields>();
  sources.set(made, { source });
  return made;
}

export const existingOf = (value: object) => sources.get(value);
