const paths = new WeakMap();
export const shownAs = (handle, path) => void paths.set(handle, path);
export const shownPathOf = (value) => typeof value === 'object' && value !== null ? paths.get(value) : undefined;
export const movable = (roots) => roots.flatMap(({ name, variable }) => (variable === undefined ? [] : [{ name, variable }]));
