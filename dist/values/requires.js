/**
 * The fields a source needs before it can list its values, in either of two forms.
 *
 * requires, requiresOf: the answer of a source, or a source around one whose need is fixed; and
 * the fields an answer names.
 * isGiven: whether the input holds a field with a value, so a source needs it no more.
 *
 * A source that always needs the same fields stands in `requires(fields, source)`: for the listed
 * fields that are missing it answers what `requires(...missing)` answers, and calls `source` only
 * with all of them. A source whose need depends on a value returns `requires(...fields)` where it
 * finds out. Nothing is checked when requires() is called: a source answers it while a call runs,
 * and adx refuses with one MISSING_VALUE issue per field it names.
 *
 * @example const labels = requires(['project'], ({ project }) => labelsOf(project));
 * @example if (project === 'shop' && team === undefined) return requires('team');
 */
import { requirementBrand } from '#core';
const requiredBy = new WeakMap();
class Required {
}
export function requires(...args) {
    if (isNames(args))
        return requirement(args);
    const [fields, source] = args;
    return (input, ctx) => {
        const [missing, ...more] = fields.filter(field => isGiven(input, field) === false);
        return missing === undefined ? source(input, ctx) : requirement([missing, ...more]);
    };
}
/** @returns the fields a requires() names, or undefined for a value it did not make */
export const requiresOf = (made) => requiredBy.get(made);
// The two forms differ by their first argument: names, or the list of the wrapper.
const isNames = (args) => typeof args[0] === 'string';
function requirement(fields) {
    const made = new Required();
    requiredBy.set(made, fields);
    return made;
}
/** @returns whether the input holds the field with a value; a key of its prototype is none */
export const isGiven = (input, field) => Object.hasOwn(input, field) && input[field] !== undefined;
