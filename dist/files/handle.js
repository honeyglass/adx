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
import { readRefusal, shown, trySync$ } from '@honeyglass/utils/ts';
import { aboutFile, atField, atRoot, Issue, inputTooLarge, kindOfIssue, NOTHING_CHANGED, Refused, refusedOf, refusedWith, shownAs, storedInvalid, unlisted, } from "../core/index.js";
import { cleaned, found, noFile, noFolder, notFound, openedOrThrown } from "./paths.js";
import { located } from "./located.js";
// A root is the one place that is no list.
const isPath = (at) => Array.isArray(at);
export class Handle {
    root;
    rel;
    kind;
    #named;
    constructor(root, rel, kind, named) {
        this.root = root;
        this.rel = cleaned(rel);
        this.kind = kind;
        this.#named = new Placed(named);
        shownAs(this);
    }
    /** The file as a message names it, such as "The CV cvs/jane.json". */
    get name() {
        return this.#named.name(this.rel);
    }
    /** The place of the file in the input of the call, for a handle the input holds. */
    place(at) {
        this.#named.place(at);
    }
    /**
     * @param work - a use of the file
     * @returns what the work answers
     * @throws its refusal with each issue that stands nowhere at the field of the file, and any
     * other error as it came
     */
    within(work) {
        return this.#named.within(work);
    }
    /**
     * Anything stands there, a link, a folder or a special file too, since a write would have to
     * replace it; a read of what is no regular file then refuses it.
     */
    get exists() {
        return this.within(() => openedOrThrown(found(this.root, this.rel, this.name)).path !== undefined);
    }
    async bytes(limit) {
        return this.within(() => readBytes(this, limit));
    }
    async text(limit) {
        return this.within(() => textOf(this, readBytes(this, limit)));
    }
    async json(limit, shape) {
        return this.within(() => this.#parsed(limit, shape));
    }
    #parsed(limit, shape) {
        // A kind the tool does not list is its bug, whatever the file holds, or whether it is there.
        const refusal = isStored(shape) ? unlisted(shape, 'reads') : undefined;
        if (refusal !== undefined)
            throw refusal;
        const text = textOf(this, readBytes(this, limit));
        // A stored kind reads its own text, converting an older format, and knows no file.
        if (isStored(shape)) {
            const read = trySync$(() => shape.parse(text));
            if (read.error !== null)
                throw aboutFile(read.error, this.name);
            return read.data;
        }
        const parsed = trySync$(() => JSON.parse(text));
        if (parsed.error !== null)
            throw invalid(`${this.name} holds no JSON`, parsed.error);
        const checked = shape.safeParse(parsed.data);
        if (checked.success)
            return checked.data;
        const [first] = checked.error.issues;
        const at = first?.path.join('.') ?? '';
        throw invalid(`${this.name} fails its schema at ${shown(at)}: ${first?.message}`);
    }
}
export class Tree {
    root;
    rel;
    #named;
    constructor(root, rel, named) {
        this.root = root;
        this.rel = cleaned(rel);
        this.#named = new Placed(named);
        shownAs(this);
    }
    /** The folder as a message names it. */
    get name() {
        return this.#named.name(this.rel);
    }
    /** The place of the folder in the input of the call. */
    place(at) {
        this.#named.place(at);
    }
    /** Each entry stands where the folder stands: the field that named the folder. */
    async *walk(suffix = '') {
        const at = this.#named.within(() => openedOrThrown(found(this.root, this.rel, this.name)));
        if (at.path === undefined)
            return;
        yield* walked(this.root, at.rel, at.path, suffix, this.#named.at());
    }
}
/** A handle for a path that leaves its root keeps the path as written, so its issue names it. */
export const handle = (root, rel, kind, named) => new Handle(root, rel, kind, named);
export const tree = (root, rel, named) => new Tree(root, rel, named);
/**
 * @param root - the root of the folder
 * @param folder - the folder, relative to the root
 * @param suffix - the end of every name listed, such as `.json`
 * @param named - where the refusals of each entry stand, and the word for an entry
 * @returns each entry directly in the folder whose name ends in the suffix, whatever it is, by
 * name, with its stem; none when the folder is not there
 * @throws a refusal NOT_A_FOLDER at the root when anything else stands at the folder's place,
 * or on its way, since no field names the folder of a list (decision 97)
 */
export function listed(root, folder, suffix, named) {
    const at = openedOrThrown(atItsRoot(root, found(root, folder, shown(folder))));
    if (at.path === undefined)
        return [];
    if (at.entry !== 'folder')
        throw refused(atRoot(noFolder(shown(folder), at.entry), root));
    const { disk } = located();
    return disk
        .names(at.path)
        .filter(name => name.endsWith(suffix) && name.length > suffix.length)
        .map(name => {
        const stem = name.slice(0, name.length - suffix.length);
        return Object.assign(handle(root, joined(at.rel, name), 'plain', named), { stem });
    });
}
/**
 * @param file - the file to read
 * @param limit - the most bytes the file may hold
 * @returns its bytes
 * @throws a refusal FILE_NOT_FOUND, NOT_A_FILE, INPUT_TOO_LARGE, or of a system error
 */
export function readBytes(file, limit) {
    const { root, rel, kind, name } = file;
    const at = openedOrThrown(found(root, rel, name));
    if (at.path === undefined)
        throw refused(notFound(root, name));
    if (at.entry !== 'file')
        throw refused(noFile(name, at.entry));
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
    throw refused(storedInvalid.issue(`${file.name} holds bytes that are no UTF-8 text`));
}
// A file the caller named is the caller's input; any other file is the tool's, which only the
// person can make smaller.
const tooLarge = (kind, message) => kind === 'in' ? inputTooLarge.issue(message) : storedInvalid.issue(message);
// Each folder in the order of its names, entered; every other entry with the suffix named, a
// link to a folder too, which is not entered.
async function* walked(root, rel, real, suffix, at) {
    const { disk } = located();
    for (const name of disk.names(real)) {
        const path = disk.join(real, name);
        const entry = disk.entry(path);
        if (entry === 'folder')
            yield* walked(root, joined(rel, name), path, suffix, at);
        const named = at === undefined ? {} : { at };
        if (entry !== 'folder' && name.endsWith(suffix)) {
            yield handle(root, joined(rel, name), 'plain', named);
        }
    }
}
/**
 * The place and the word of a file or a folder. The place is set once: by the author for
 * root.file(), or by the call for a value of the input.
 */
class Placed {
    #as;
    #at;
    constructor({ at, as }) {
        this.#at = at;
        this.#as = as;
    }
    at() {
        return this.#at;
    }
    place(at) {
        this.#at ??= at;
    }
    name(rel) {
        return this.#as === undefined ? shown(rel) : `The ${this.#as} ${shown(rel)}`;
    }
    // An issue that already stands somewhere, such as at the root, keeps its place, and so does a
    // bug, which stands at no place.
    within(work) {
        const { data, error } = trySync$(work);
        if (error === null)
            return data;
        const at = this.#at;
        if (error instanceof Refused === false || at === undefined)
            throw error;
        const placed = (issue) => (isPath(at) ? atField(issue, at) : atRoot(issue, at));
        // A bug of the tool, such as a stored kind it does not list, is no refusal of the file.
        const ofFile = (issue) => issue.path === undefined && kindOfIssue(issue) !== 'bug';
        const issues = error.issues.map(issue => (ofFile(issue) ? placed(issue) : issue));
        const [first, ...rest] = issues;
        if (first === undefined)
            throw error;
        throw refusedWith([first, ...rest], readRefusal(error.message)?.state ?? NOTHING_CHANGED, error);
    }
}
// An issue of the folder of a list stands at the root; one that stands somewhere keeps its place.
const atItsRoot = (root, at) => at instanceof Issue && at.path === undefined ? atRoot(at, root) : at;
const joined = (rel, name) => (rel === '.' ? name : `${rel}/${name}`);
const refused = (issue) => refusedWith([issue], NOTHING_CHANGED);
// A Zod schema checks a value; a stored kind has no safeParse and reads the text itself.
const isStored = (shape) => 'safeParse' in shape === false;
const invalid = (message, cause) => refusedWith([storedInvalid.issue(message)], NOTHING_CHANGED, cause);
