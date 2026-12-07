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
import { requirementBrand } from "../core/index.js";
const requiredBy = new WeakMap();
class Required {
}
/**
 * Returned by a source that cannot answer before other fields are known.
 * Name every field that is surely missing at this point; adx refuses with one issue per field.
 */
export function requires(...fields) {
    const made = new Required();
    requiredBy.set(made, fields);
    return made;
}
/** @returns the fields a requires() names, or undefined for a value it did not make */
export const requiresOf = (made) => requiredBy.get(made);
