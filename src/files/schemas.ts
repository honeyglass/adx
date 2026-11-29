/**
 * The field schemas adx gives: paths inside a root, a safe name, and text with line breaks.
 *
 * dir, inFile, outFile: a path the caller writes, which a handler gets as a Dir or a File.
 * id: a name of letters, digits, `-` and `_`, safe in a path and in a URL.
 * multiline: a string that may hold line breaks and tabs, and no other control character.
 *
 * This is the one file of files/ that calls Zod. A path schema checks nothing itself: it only
 * makes the handle, and the call checks its path against the disk before plan or run, so the
 * check stands where the file is.
 *
 * @example const NoteIn = z.object({ file: outFile(home, { as: 'note' }), text: multiline() });
 */
import { z } from 'zod';
import { ID, MULTILINE } from '../core/index.ts';
import type { Dir, File, Root } from '../core/index.ts';
import { handle, tree } from './handle.ts';
import { wordOf } from './words.ts';

/**
 * The transform of each path schema made without its word, which the start checks refuse
 * (decision 93). A clone Zod makes of a schema, by `.describe()`, `.refine()` or `.meta()`, keeps
 * the same transform on the out side of its pipe, so the mark holds for every form of the field.
 */
const unnamed = new WeakSet<object>();

/** A walked entry stands at the field of the folder, its message naming it by its path alone. */
export function dir(root: Root, options: { as: string }): z.ZodType<Dir, string> {
  const as = wordOf(options?.as);
  return path(as, rel => tree(root, rel, { as }));
}

export function inFile(root: Root, options: { as: string }): z.ZodType<File, string> {
  const as = wordOf(options?.as);
  return path(as, rel => handle(root, rel, 'in', { as }));
}

export function outFile(root: Root, options: { as: string }): z.ZodType<File, string> {
  const as = wordOf(options?.as);
  return path(as, rel => handle(root, rel, 'out', { as }));
}

/** @returns whether the schema is the transform of a path field made without its word */
export const isUnnamed = (schema: object) => unnamed.has(schema);

function path<T>(as: string | undefined, made: (rel: string) => T) {
  const transform = z.transform(made);
  if (as === undefined) unnamed.add(transform);
  return z.string().pipe(transform);
}

export function id() {
  return z.string().check(ID);
}

/** A string that may hold line breaks; a plain z.string() takes one line. */
export function multiline() {
  return z.string().check(MULTILINE);
}
