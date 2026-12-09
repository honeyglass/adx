/**
 * The field schemas adx gives: paths inside a root, a safe name, and text with line breaks.
 *
 * dir, inFile, outFile: a path the caller writes, which a handler gets as a Dir or a File; an
 * inFile with `remote` takes an address too, which a handler gets as a RemoteFile.
 * Roots: the root of a field, or its roots in their order.
 * isUnnamed, writtenRoot, rootsOf, remoteOf: a path field made without its label, the root of a
 * file to write, the roots of any path field, and the remote of an inFile.
 * id: a name of letters, digits, `-` and `_`, safe in a path and in a URL.
 * multiline: a string that may hold line breaks and tabs, and no other control character.
 *
 * Of files/, only this file imports Zod; handle.ts checks a file's JSON with the author's schema,
 * which it names by core's names. A path schema checks nothing itself: it only makes the handle,
 * and the call checks its path against the disk before plan or run, so the check stands where
 * the file is. The handle names an absolute path inside its root relative to the root, so one
 * path is named one way.
 *
 * @example const NoteIn = z.object({ file: outFile(home, { label: 'note' }), text: multiline() });
 */
import { z } from 'zod';
import type { Dir, File, RemoteFile, Remote, Root } from '#core';
/**
 * The root of a field, or its roots in their order: a relative path counts from the first one.
 * `Root` stands with its argument written out: with the argument left to its default, the
 * compiler takes this alias for another type than the same union written in place.
 */
export type Roots = Root<boolean> | readonly [Root<boolean>, ...Root<boolean>[]];
/** A walked entry stands at the field of the directory, its message naming it by its path alone. */
export declare function dir(roots: Roots, options: {
    label: string;
}): z.ZodType<Dir, string>;
/**
 * With `remote`, a value with a scheme and `//` is an address the remote reads, and any other
 * value a file under the roots, as without it. Which address it may be, the call checks before
 * the handler, and each read again where it sends.
 */
export declare function inFile(roots: Roots, options: {
    label: string;
    remote?: undefined;
}): z.ZodType<File, string>;
export declare function inFile(roots: Roots, options: {
    label: string;
    remote: Remote<true>;
}): z.ZodType<File | RemoteFile, string>;
export declare function outFile(root: Root, options: {
    label: string;
}): z.ZodType<File, string>;
/** @returns whether the schema is the transform of a path field made without its label */
export declare const isUnnamed: (schema: object) => boolean;
/** @returns the root an outFile writes into, for the transform of one, else undefined */
export declare const writtenRoot: (schema: object) => Root<boolean> | undefined;
/** @returns the roots of a path field, for the transform of one, else none */
export declare const rootsOf: (schema: object) => readonly Root<boolean>[];
/** @returns the remote of an inFile that takes an address, for the transform of one, else undefined */
export declare const remoteOf: (schema: object) => Remote<true> | undefined;
export declare function id(): z.ZodString;
/** A string that may hold line breaks; a plain z.string() takes one line. */
export declare function multiline(): z.ZodString;
