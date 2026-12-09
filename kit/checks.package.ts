/**
 * The directory of the tool's package.json, next to which the fingerprints of the stored kinds lie.
 *
 * packageDirectory: that directory, or undefined while it is not known.
 *
 * Not decided yet: how adx finds the directory at run time. The check of the stored data asks this
 * one function, so the decision changes this function only. Until then it answers undefined, and
 * the check is not probed.
 *
 * @example const directory = packageDirectory();
 */

/** @returns undefined: how adx finds the directory is open */
export const packageDirectory = (): string | undefined => undefined;
