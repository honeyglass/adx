/**
 * A file and a folder of a root, as a handler reads them.
 *
 * Handle, handle: a file of a root, from root.file(), from a path of the input, or from a walk.
 * Tree, tree: a folder of a root, from a path of the input.
 * listed: the entries of one folder of a root whose names end in a suffix, for root.list().
 * readBytes, textOf: the bytes of a file, at most a limit, and their text, for a read and for
 * files.update.
 *
 * A handle holds its root and its path, and finds the file only when it is used, inside the call
 * that runs. Every read takes a limit: a file past it is refused, never cut, since a cut text
 * written back by files.update would lose the rest. No read, walk or list follows a link: a list
 * and a walk name every entry, whatever it is, and a read of one that is no regular file is
 * refused, so nothing is passed over in silence.
 *
 * @example const text = await home.file('notes.txt').text(4096);
 */
import { shown, trySync$ } from '@honeyglass/utils/ts';
import { aboutFile, fileNotFound, inputTooLarge, NOTHING_CHANGED, refusedOf, refusedWith, shownAs, storedInvalid, unlisted, } from "../core/index.js";
import { cleaned, found, noFile, noFolder, openedOrThrown } from "./paths.js";
import { located } from "./located.js";
export class Handle {
    root;
    rel;
    kind;
    constructor(root, rel, kind) {
        this.root = root;
        this.rel = cleaned(rel);
        this.kind = kind;
        shownAs(this);
    }
    /**
     * Anything stands there, a link, a folder or a special file too, since a write would have to
     * replace it; a read of what is no regular file then refuses it.
     */
    get exists() {
        return openedOrThrown(found(this.root, this.rel)).path !== undefined;
    }
    async bytes(limit) {
        return readBytes(this, limit);
    }
    async text(limit) {
        return textOf(this, readBytes(this, limit));
    }
    async json(limit, shape) {
        // A kind the tool does not list is its bug, whatever the file holds, or whether it is there.
        const refusal = isStored(shape) ? unlisted(shape, 'reads') : undefined;
        if (refusal !== undefined)
            throw refusal;
        const text = await this.text(limit);
        // A stored kind reads its own text, converting an older format, and knows no file.
        if (isStored(shape)) {
            const read = trySync$(() => shape.parse(text));
            if (read.error !== null)
                throw aboutFile(read.error, this.rel);
            return read.data;
        }
        const parsed = trySync$(() => JSON.parse(text));
        if (parsed.error !== null)
            throw invalid(`${shown(this.rel)} holds no JSON`, parsed.error);
        const checked = shape.safeParse(parsed.data);
        if (checked.success)
            return checked.data;
        const [first] = checked.error.issues;
        const at = first?.path.join('.') ?? '';
        throw invalid(`${shown(this.rel)} fails its schema at ${shown(at)}: ${first?.message}`);
    }
}
export class Tree {
    root;
    rel;
    constructor(root, rel) {
        this.root = root;
        this.rel = cleaned(rel);
        shownAs(this);
    }
    async *walk(suffix = '') {
        const at = openedOrThrown(found(this.root, this.rel));
        if (at.path === undefined)
            return;
        yield* walked(this.root, at.rel, at.path, suffix);
    }
}
/** A handle for a path that leaves its root keeps the path as written, so its issue names it. */
export const handle = (root, rel, kind) => new Handle(root, rel, kind);
export const tree = (root, rel) => new Tree(root, rel);
/**
 * @param root - the root of the folder
 * @param folder - the folder, relative to the root
 * @param suffix - the end of every name listed, such as `.json`
 * @returns each entry directly in the folder whose name ends in the suffix, whatever it is, by
 * name, with its stem; none when the folder is not there
 * @throws a refusal NOT_A_FOLDER when anything else stands at the folder's place
 */
export function listed(root, folder, suffix) {
    const at = openedOrThrown(found(root, folder));
    if (at.path === undefined)
        return [];
    if (at.entry !== 'folder')
        throw refused(noFolder(folder, at.entry));
    const { disk } = located();
    return disk
        .names(at.path)
        .filter(name => name.endsWith(suffix) && name.length > suffix.length)
        .map(name => {
        const stem = name.slice(0, name.length - suffix.length);
        return Object.assign(handle(root, joined(at.rel, name), 'plain'), { stem });
    });
}
/**
 * @param root - the root of the file
 * @param rel - the file, relative to the root
 * @param limit - the most bytes the file may hold
 * @returns its bytes
 * @throws a refusal FILE_NOT_FOUND, NOT_A_FILE, INPUT_TOO_LARGE, or of a system error
 */
export function readBytes({ root, rel, kind }, limit) {
    const at = openedOrThrown(found(root, rel));
    const name = shown(rel);
    if (at.path === undefined)
        throw refused(fileNotFound.issue(`${name} is not in the root ${root.name}`));
    if (at.entry !== 'file')
        throw refused(noFile(rel, at.entry));
    const { disk } = located();
    const path = at.path;
    const read = trySync$(() => disk.read(path, limit));
    if (read.error !== null)
        throw refusedOf(read.error, NOTHING_CHANGED);
    if (read.data === undefined)
        throw refused(tooLarge(kind, `${name} holds more than ${limit} bytes`));
    return read.data;
}
/**
 * Bytes that are no UTF-8 are refused, never turned into U+FFFD, so a text written back by
 * files.update holds what the file held.
 *
 * @param file - the file the bytes came from
 * @param bytes - its bytes
 * @returns its text, a byte order mark kept
 * @throws a refusal STORED_INVALID for bytes that are no UTF-8
 */
export function textOf(file, bytes) {
    const text = located().disk.decode(bytes);
    if (text !== undefined)
        return text;
    throw refused(storedInvalid.issue(`${shown(file.rel)} holds bytes that are no UTF-8 text`));
}
// A file the caller named is the caller's input; any other file is the tool's, which only the
// person can make smaller.
const tooLarge = (kind, message) => kind === 'in' ? inputTooLarge.issue(message) : storedInvalid.issue(message);
// Each folder in the order of its names, entered; every other entry with the suffix named, a
// link to a folder too, which is not entered.
async function* walked(root, rel, real, suffix) {
    const { disk } = located();
    for (const name of disk.names(real)) {
        const path = disk.join(real, name);
        const entry = disk.entry(path);
        if (entry === 'folder')
            yield* walked(root, joined(rel, name), path, suffix);
        if (entry !== 'folder' && name.endsWith(suffix))
            yield handle(root, joined(rel, name), 'plain');
    }
}
const joined = (rel, name) => (rel === '.' ? name : `${rel}/${name}`);
const refused = (issue) => refusedWith([issue], NOTHING_CHANGED);
// A Zod schema checks a value; a stored kind has no safeParse and reads the text itself.
const isStored = (shape) => 'safeParse' in shape === false;
const invalid = (message, cause) => refusedWith([storedInvalid.issue(message)], NOTHING_CHANGED, cause);
