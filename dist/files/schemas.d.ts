/**
 * The field schemas adx gives: paths inside a root, a safe name, and text with line breaks.
 *
 * dir, inFile, outFile: a path the caller writes, which a handler gets as a Dir or a File.
 * Roots: the root of a field, or its roots in their order.
 * isUnnamed, writtenRoot, rootsOf: a path field made without its word, the root of a file to
 * write, and the roots of any path field.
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
import type { Dir, File, Root } from '../core/index.ts';
/**
 * The root of a field, or its roots in their order, the first one first (decision 96). `Root`
 * stands with its argument written out: with the argument left to its default, the compiler
 * takes this alias for another type than the same union written in place, as the prototype
 * declares it, and the check of the build against the prototype compares the two by identity.
 */
export type Roots = Root<boolean> | readonly [Root<boolean>, ...Root<boolean>[]];
/** A walked entry stands at the field of the folder, its message naming it by its path alone. */
export declare function dir(roots: Roots, options: {
    as: string;
}): z.ZodType<Dir, string>;
export declare function inFile(roots: Roots, options: {
    as: string;
}): z.ZodType<File, string>;
export declare function outFile(root: Root, options: {
    as: string;
}): z.ZodType<File, string>;
/** @returns whether the schema is the transform of a path field made without its word */
export declare const isUnnamed: (schema: object) => boolean;
/** @returns the root an outFile writes into, for the transform of one, else undefined */
export declare const writtenRoot: (schema: object) => Root<boolean> | undefined;
/** @returns the roots of a path field, for the transform of one, else none */
export declare const rootsOf: (schema: object) => readonly Root<boolean>[];
export declare function id(): z.ZodString;
/** A string that may hold line breaks; a plain z.string() takes one line. */
export declare function multiline(): z.ZodString;
