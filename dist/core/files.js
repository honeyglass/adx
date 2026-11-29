const paths = new WeakMap();
/** Marks a file or folder adx made, so a step writes its path cleaned, relative to its root. */
export const shownAs = (handle) => void paths.set(handle, handle.rel);
/** @returns the path of a file or folder adx made, or undefined for any other value */
export const pathOf = (value) => typeof value === 'object' && value !== null ? paths.get(value) : undefined;
/**
 * A root from envDir has a variable, and only such a root takes an option of its name.
 *
 * @param roots - each root of a tool by its name, with its variable when it has one
 * @returns each root a call can move, with its variable
 */
export const movable = (roots) => roots.flatMap(({ name, variable }) => (variable === undefined ? [] : [{ name, variable }]));
