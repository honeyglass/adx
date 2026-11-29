/**
 * The field schemas adx gives: paths inside a root, a safe name, and text with line breaks.
 *
 * dir, inFile, outFile: a path the caller writes, which a handler gets as a Dir or a File.
 * isUnnamed, writtenRoot: a path field made without its word, and the root of a file to write.
 * id: a name of letters, digits, `-` and `_`, safe in a path and in a URL.
 * multiline: a string that may hold line breaks and tabs, and no other control character.
 *
 * This is the one file of files/ that calls Zod. A path schema checks nothing itself: it only
 * makes the handle, and the call checks its path against the disk before plan or run, so the
 * check stands where the file is. The handle names an absolute path inside its root relative to
 * the root (decision 96).
 *
 * @example const NoteIn = z.object({ file: outFile(home, { as: 'note' }), text: multiline() });
 */
import { z } from 'zod';
import { ID, MULTILINE } from '../core/index.ts';
import { shownAs } from '../core/index.ts';
import type { Dir, File, Root } from '../core/index.ts';
import { handle, tree } from './handle.ts';
import { cleaned, fromCwd } from './paths.ts';
import { isReadOnly } from './roots.ts';
import { wordOf } from './words.ts';

/**
 * The transform of each path schema made without its word, which the start checks refuse
 * (decision 93). A clone Zod makes of a schema, by `.describe()`, `.refine()` or `.meta()`, keeps
 * the same transform on the out side of its pipe, so the mark holds for every form of the field.
 */
const unnamed = new WeakSet<object>();

/** The transform of each outFile, by the root it writes into, for the start checks (decision 96). */
const writes = new WeakMap<object, Root>();

/** A walked entry stands at the field of the folder, its message naming it by its path alone. */
export function dir(root: Root, options: { as: string }): z.ZodType<Dir, string> {
  const as = wordOf(options?.as);
  return path(
    as,
    rel => fromCwdIn(root, rel, (given, typed) => tree(root, given, { as, typed })),
    undefined,
  );
}

export function inFile(root: Root, options: { as: string }): z.ZodType<File, string> {
  const as = wordOf(options?.as);
  return path(
    as,
    rel => fromCwdIn(root, rel, (given, typed) => handle(root, given, 'in', { as, typed })),
    undefined,
  );
}

export function outFile(root: Root, options: { as: string }): z.ZodType<File, string> {
  const as = wordOf(options?.as);
  return path(
    as,
    rel => fromCwdIn(root, rel, (given, typed) => handle(root, given, 'out', { as, typed })),
    root,
  );
}

/**
 * In a root that only reads, the caller's relative path starts at the working directory (decision
 * 96), so the value is made from the path from there; a step then carries that path, since the
 * next call reads a relative one from its own working directory. A message names a path that
 * leads out of the root as the caller typed it.
 */
function fromCwdIn<T extends File | Dir>(
  root: Root,
  rel: string,
  made: (given: string, typed: string) => T,
): T {
  if (isReadOnly(root) === false) return made(rel, rel);
  const given = fromCwd(rel);
  const value = made(given, rel);
  shownAs(value, cleaned(given));
  return value;
}

/** @returns whether the schema is the transform of a path field made without its word */
export const isUnnamed = (schema: object) => unnamed.has(schema);

/** @returns the root an outFile writes into, for the transform of one, else undefined */
export const writtenRoot = (schema: object) => writes.get(schema);

function path<T>(as: string | undefined, made: (rel: string) => T, written: Root | undefined) {
  const transform = z.transform(made);
  if (as === undefined) unnamed.add(transform);
  if (written !== undefined) writes.set(transform, written);
  return z.string().pipe(transform);
}

export function id() {
  return z.string().check(ID);
}

/** A string that may hold line breaks; a plain z.string() takes one line. */
export function multiline() {
  return z.string().check(MULTILINE);
}
