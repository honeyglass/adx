import { existingBrand } from '#core';
const sources = new WeakMap();
class ExistingNames {
}
export function existing(source) {
    const made = new ExistingNames();
    sources.set(made, { source });
    return made;
}
export const existingOf = (value) => sources.get(value);
