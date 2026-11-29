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
import { ID, MULTILINE } from "../core/index.js";
import { handle, tree } from "./handle.js";
import { wordOf } from "./words.js";
/** Each path schema made without its word, which the start checks refuse (decision 93). */
const unnamed = new WeakSet();
/** A walked entry stands at the field of the folder, its message naming it by its path alone. */
export function dir(root, options) {
    const as = wordOf(options?.as);
    return made(as, z.string().transform(rel => tree(root, rel, { as })));
}
export function inFile(root, options) {
    const as = wordOf(options?.as);
    return made(as, z.string().transform(rel => handle(root, rel, 'in', { as })));
}
export function outFile(root, options) {
    const as = wordOf(options?.as);
    return made(as, z.string().transform(rel => handle(root, rel, 'out', { as })));
}
/** @returns whether the schema is a path field made without the word a message names it by */
export const isUnnamed = (schema) => unnamed.has(schema);
function made(as, schema) {
    if (as === undefined)
        unnamed.add(schema);
    return schema;
}
export function id() {
    return z.string().check(ID);
}
/** A string that may hold line breaks; a plain z.string() takes one line. */
export function multiline() {
    return z.string().check(MULTILINE);
}
