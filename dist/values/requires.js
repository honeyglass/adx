import { requirementBrand } from '#core';
const requiredBy = new WeakMap();
class Required {
}
export function requires(...args) {
    if (areFields(args))
        return requirement(args);
    const [fields, source, ...rest] = args;
    if (areFields(fields) === false || isSource(source) === false || rest.length > 0)
        return misshaped;
    const wrapper = (input, ctx) => {
        const [missing, ...more] = fields.filter(field => isGiven(input, field) === false);
        return missing === undefined ? source(input, ctx) : requirement([missing, ...more]);
    };
    return wrapper;
}
export const requiresOf = (made) => requiredBy.get(made);
const areFields = (value) => Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string');
const isSource = (value) => typeof value === 'function';
const misshaped = () => undefined;
function requirement(fields) {
    const made = new Required();
    requiredBy.set(made, fields);
    return made;
}
export const isGiven = (input, field) => Object.hasOwn(input, field) && input[field] !== undefined;
