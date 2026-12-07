/**
 * The source of a new name: it answers the names that already exist, and refuses none of them.
 *
 * existing, takerOf: the source, and the function that answers the existing names.
 *
 * Whether a name may be written over is the write's to decide, not the source's: the write
 * refuses a file that exists unless the call gives --replace.
 *
 * @example values: { name: existing(friendNames) },
 */
import { existingBrand } from "../core/index.js";
const takers = new WeakMap();
class Taking {
}
/** For a new name: answers the names that already exist. It refuses nothing. */
export function existing(taken) {
    const made = new Taking();
    takers.set(made, { taken });
    return made;
}
/** @returns what answers the names of an existing(), or undefined for any other value */
export const takerOf = (value) => takers.get(value);
