/**
 * The answer of a source that cannot list its values before other fields are known.
 *
 * requires, requiresOf: the answer, and the fields it names.
 *
 * Nothing is checked when requires() is called: a source answers it while a call runs, and adx
 * refuses with one MISSING_VALUE issue per field it names.
 *
 * @example if (project === undefined) return requires('project');
 */
import { requirementBrand } from '../core/index.ts';
import type { Requirement } from '../core/index.ts';

const requiredBy = new WeakMap<object, readonly string[]>();

class Required<K extends string> implements Requirement<K> {
  declare readonly [requirementBrand]: K;
}

/**
 * Returned by a source that cannot answer before other fields are known.
 * Name every field that is surely missing at this point; adx refuses with one issue per field.
 */
export function requires<K extends string>(...fields: [K, ...K[]]): Requirement<K> {
  const made = new Required<K>();
  requiredBy.set(made, fields);
  return made;
}

/** @returns the fields a requires() names, or undefined for a value it did not make */
export const requiresOf = (made: object) => requiredBy.get(made);
