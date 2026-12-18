/**
 * Roots: the directories a tool may use, and where each one lies.
 *
 * envDir, marker, cwd: a directory the person can move, the nearest directory up that holds a file, and
 * the working directory.
 * root, Place, placeOf, fixedPathOf, followsCwd: a root under its name, with what it holds, where
 * it lies as the call reads it, a fixed path as the call takes it, and whether it lies where the
 * working directory is.
 * descriptionOf, shownLocation, rootOptions: what a root holds and where it lies by default, as
 * `schema` shows them, and each root by its name, with the variable that moves it, if any.
 * isReadOnly, readOnlyIssue, fixedIssue, markerIssue, locationIssue, shippedIssue: whether a root
 * only reads, the DECLARATION of a root declared wrong, and a refusal of a shipped file as a bug.
 *
 * Nothing is checked when a root is made: a tool makes its roots when its files load, and the
 * call finds each directory. A root answers files at once and reads them only when they are used.
 *
 * @example const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
 */
import { shown } from '@honeyglass/utils/ts';
import { actionOfIssue, asBug, declaration, factsOf, linkedDir, refusedWith, systemRefused, UNKNOWN_STATE, withoutUser, } from '#core';
import { directoryAt, handle, listed } from "./handle.js";
import { wordOf } from "./words.js";
import { SHIPPED_HINT, WRITABLE } from "./limits.js";
const places = new WeakMap();
/**
 * A directory the person can move with a variable. Without a location, the directory is `~/.<tool name>`,
 * such as `~/.hello`; a second argument sets a location of its own.
 */
export function envDir(variable, location) {
    return made({ kind: 'env', variable, location });
}
export function marker(file) {
    return made({ kind: 'marker', file });
}
export const cwd = made({ kind: 'cwd' });
function made(place) {
    const source = {};
    places.set(source, place);
    return source;
}
const roots = new WeakMap();
const texts = new WeakMap();
const reads = new WeakMap();
export function root(name, from, options) {
    const made = new Directory(name);
    // A URL is copied, so no later change of the author's object, nor a subclass, moves it.
    const kept = from instanceof URL ? new URL(from.href) : from;
    // A source no function of adx made has no place; the call refuses it when the root is used.
    const place = typeof kept === 'string' || kept instanceof URL
        ? { kind: 'fixed', path: kept }
        : places.get(kept);
    if (place !== undefined)
        roots.set(made, place);
    texts.set(made, options?.description);
    reads.set(made, options?.readOnly);
    return made;
}
/**
 * An allow-list: a root takes a write only when `readOnly` is left out or `false`. Any other
 * value only reads, and the start checks refuse one that is no boolean.
 *
 * @returns whether adx stages no write into the root
 */
export const isReadOnly = (root) => WRITABLE.includes(reads.get(root)) === false;
/** @returns the DECLARATION of a root whose `readOnly` is neither absent nor a boolean */
export function readOnlyIssue(root) {
    const value = reads.get(root);
    if (value === undefined || typeof value === 'boolean')
        return undefined;
    return declaration.issue(`the root ${root.name} has a readOnly that is no boolean`);
}
/**
 * An allow-list: a fixed path is taken only as fixedPathOf takes it, and only for a root whose
 * `readOnly` is `true`, since adx writes into no directory of a package.
 *
 * @returns the DECLARATION of a root at a fixed path that fixedPathOf refuses or that may be
 * written
 */
export function fixedIssue(root, disk) {
    const place = placeOf(root);
    if (place?.kind !== 'fixed')
        return undefined;
    const path = fixedPathOf(root, place.path, disk);
    if (typeof path !== 'string')
        return path;
    if (reads.get(root) === true)
        return undefined;
    return declaration.issue(`the root ${root.name} lies at a fixed path, which only a root with readOnly: true takes`);
}
/**
 * An allow-list, the one the start check and the use of the root share: a path is taken only
 * when it is absolute, POSIX's pathname that begins with a slash and holds no NUL. Only the
 * system knows which URL names a path, so a URL turns into one on the disk alone, and its path
 * passes the same check.
 *
 * @param root - a root at a fixed path
 * @param from - its fixed path as the author gave it
 * @param disk - the disk of the call
 * @returns the path, or the DECLARATION of a path that is not absolute or of a URL that names
 * none, such as an https URL, shown without its user and password
 */
export function fixedPathOf(root, from, disk) {
    if (from instanceof URL) {
        const path = disk.fileURLToPath(from);
        if (path !== undefined)
            return fixedPathOf(root, path, disk);
        const message = `the root ${root.name} lies at ${shown(withoutUser(from))}, a URL that names no path`;
        return declaration.issue(message);
    }
    if (from.startsWith('/') && from.includes('\0') === false)
        return from;
    return declaration.issue(`the root ${root.name} lies at ${shown(from)}, no absolute path`);
}
/**
 * A definition, from POSIX: NUL ends every path, so a marker that holds one names no file the
 * search could find.
 *
 * @returns the DECLARATION of a root whose marker holds a NUL
 */
export function markerIssue(root) {
    const place = placeOf(root);
    if (place?.kind !== 'marker' || place.file.includes('\0') === false)
        return undefined;
    return declaration.issue(`the root ${root.name} looks for ${shown(place.file)}, no file name`);
}
/**
 * The same definition for the location of a root from envDir.
 *
 * @returns the DECLARATION of a root whose location holds a NUL
 */
export function locationIssue(root) {
    const place = placeOf(root);
    if (place?.kind !== 'env' || place.location?.includes('\0') !== true)
        return undefined;
    return declaration.issue(`the root ${root.name} lies at ${shown(place.location)}, no path`);
}
/** @returns what the root holds, or undefined for a root made without it or not by adx */
export const descriptionOf = (root) => wordOf(texts.get(root));
/**
 * `schema` answers the same in every directory, so it shows the location no variable or option moved;
 * a marker and cwd have no fixed directory, so they are said in words. A fixed path is where the
 * tool is installed, which the answer leaves out.
 *
 * @param root - a root of the tool
 * @param tool - the name of the tool, for the default directory `~/.<tool>`
 * @returns where the root lies by default, or undefined for a fixed path and a root adx did not
 * make
 */
export function shownLocation(root, tool) {
    const place = placeOf(root);
    if (place?.kind === 'env')
        return place.location ?? `~/.${tool}`;
    if (place?.kind === 'marker') {
        return `the nearest directory from the working directory up that holds ${place.file}`;
    }
    return place?.kind === 'cwd' ? 'the working directory' : undefined;
}
/**
 * A root from envDir takes an option of its name, which wins over its variable.
 *
 * @param roots - the roots of a tool
 * @returns each root by its name, with its variable when it is a root from envDir
 */
export const rootOptions = (roots) => roots.map((root) => {
    const place = placeOf(root);
    return place?.kind === 'env'
        ? { name: root.name, variable: place.variable }
        : { name: root.name };
});
/** @returns where the root lies, or undefined for a value adx did not make */
export const placeOf = (value) => roots.get(value);
const SYSTEM_REFUSED = factsOf(systemRefused).code;
/**
 * A property: the files of a root at a fixed path are the tool's own, so a refusal of one no
 * field chose, or of the directory itself, says the install is broken, which no call can fix. A
 * system error stays SYSTEM_REFUSED with action ask, since the person settles it, and an issue that
 * is a bug already keeps its hint.
 *
 * @param root - the root of the file or directory
 * @param issue - the issue of the refusal
 * @returns the issue with action bug for a root at a fixed path, else as it came
 */
export function shippedIssue(root, issue) {
    const kept = placeOf(root)?.kind !== 'fixed' || issue.code === SYSTEM_REFUSED;
    if (kept || actionOfIssue(issue) === 'bug')
        return issue;
    return asBug(issue, SHIPPED_HINT);
}
/** @returns whether the root lies where the working directory is: a marker and cwd */
export const followsCwd = (root) => {
    const kind = placeOf(root)?.kind;
    return kind === 'marker' || kind === 'cwd';
};
/**
 * A field is a word, and a root is one that root() made; anything else names no place. Without
 * `at`, the place is the root itself.
 *
 * @param of - what the options belong to, as the DECLARATION names it
 * @param root - the root of the file or the list
 * @param options - `at` and `label` as the author gave them
 * @returns the place and the word
 * @throws a bug refusal, DECLARATION, when the label is missing or a given `at` names no place
 */
function named(of, root, options) {
    const given = options?.at;
    const at = given === undefined ? root : given;
    const label = wordOf(options?.label);
    const field = wordOf(at);
    const place = field === undefined ? (at instanceof Directory ? at : undefined) : [field];
    if (place !== undefined && label !== undefined)
        return { at: place, label };
    const wrong = [
        place === undefined ? 'an at that names no field or root' : [],
        label === undefined ? 'no label' : [],
    ]
        .flat()
        .join(', and ');
    const issue = declaration.issue(`${of} of the root ${root.name} has ${wrong}`);
    throw refusedWith([issue], UNKNOWN_STATE);
}
class Directory {
    name;
    constructor(name) {
        this.name = name;
    }
    /**
     * @throws a bug refusal, DECLARATION, for a file without its label or with an `at` of no place
     */
    file(path, options) {
        return handle(this, path, 'plain', named(`the file ${shown(path)}`, this, options));
    }
    /**
     * @throws a bug refusal, DECLARATION, for a list without its label or with an `at` of no place
     */
    async list(dir, suffix, options) {
        return listed(this, dir, suffix, named(`the list ${shown(dir)}`, this, options));
    }
    /**
     * A run links the directory in only when the root only reads, which the run asks, so a program
     * cannot change the tool's data through it.
     */
    dir(path) {
        return linkedDir({
            readOnly: () => isReadOnly(this),
            ofProgram: false,
            directory: () => directoryAt(this, path),
        });
    }
}
