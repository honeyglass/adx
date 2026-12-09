/**
 * The words an author gives a file and a root, as adx checks them where they are used.
 *
 * wordOf: a text an author gave, such as the `label` of a file, or undefined for none.
 *
 * A word stands in a message to the caller, so it must say something: any string with a
 * character that is no space. What it says is the author's.
 *
 * @example const label = wordOf(options?.label);
 */

/** @returns the value when it is a string with a character that is no space, else undefined */
export const wordOf = (value: unknown) =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;
