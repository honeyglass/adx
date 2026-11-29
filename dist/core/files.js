const paths = new WeakMap();
/**
 * Marks a file or folder adx made, so a step writes its path as the next call finds it: cleaned
 * and relative to its root, or, for a root that only reads, where the call found it (decision 96).
 */
export const shownAs = (handle, path) => void paths.set(handle, path);
/** @returns the path of a file or folder adx made, or undefined for any other value */
export const pathOf = (value) => typeof value === 'object' && value !== null ? paths.get(value) : undefined;
/**
 * A root from envDir has a variable, and only such a root takes an option of its name.
 *
 * @param roots - each root of a tool by its name, with its variable when it has one
 * @returns each root a call can move, with its variable
 */
export const movable = (roots) => roots.flatMap(({ name, variable }) => (variable === undefined ? [] : [{ name, variable }]));
