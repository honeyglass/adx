import type { Issue } from '#core';
import type { Checked, Dir, File, Path, Root, Schema, Stored } from '#core';
/**
 * What the field of a handle takes; `plain` is a handle the author made, which no field checks,
 * and `walked` an entry below a directory the caller named, which a walk found.
 */
export type Kind = 'plain' | 'walked' | 'in' | 'out' | 'dir';
/**
 * Where the refusals of a file or a directory stand, a place of the input or a root, and the label
 * for it in a message. A path field leaves `at` out: the call sets it to the place of the value
 * in the input. `typed` is the path as the caller typed it, where adx walks another form of it,
 * such as a `..` joined to a directory, so every message names it as typed.
 */
export type Named = {
    at?: Place;
    label?: string;
    typed?: string;
};
/** A field with the parts below it, or a root for a file no field names. */
export type Place = Path<string> | Root;
export declare class Handle implements File {
    #private;
    readonly root: Root;
    readonly path: string;
    readonly kind: Kind;
    constructor(root: Root, path: string, kind: Kind, named: Named);
    /** A field that walks another form names it, else the path stands as written. */
    get typed(): string;
    /** Whether the caller chose the path, by a field of the input or a directory above it. */
    get chosen(): boolean;
    /**
     * A write follows no link at its end, whatever field named the file: an inFile follows its
     * last link to read, and a write of it must not.
     *
     * @returns PATH_OUTSIDE when the path as written ends in a link outside the root, else undefined
     */
    writeIssue(): Issue<never> | undefined;
    /** The file as a message names it, such as "The CV cvs/jane.json", or by its path alone. */
    get name(): string;
    /** The file as a message names it by its label, or undefined for a file without one. */
    get label(): string | undefined;
    /** The place of the file in the input of the call, for a handle the input holds. */
    place(at: Path<string>): void;
    /**
     * @param work - a use of the file
     * @returns what the work answers
     * @throws its refusal with each issue that stands nowhere at the field of the file, and any
     * other error as it came
     */
    within<Returned>(work: () => Returned): Returned;
    /**
     * For a failure after the plan, such as the commit, whose place was checked at the plan.
     *
     * @param error - any error of a use of the file
     * @returns its refusal with each issue that stands nowhere at the place of the file, or the
     * error as it came
     */
    placed(error: unknown): unknown;
    /**
     * Anything stands there, a link, a directory or a special file too, since a write would have to
     * replace it; a read of what is no regular file then refuses it.
     */
    get exists(): boolean;
    bytes(limit: number): Promise<Uint8Array<ArrayBufferLike>>;
    text(limit: number): Promise<string>;
    json<Current>(limit: number, schema: Stored<Current, any>): Promise<Current>;
    json<FileSchema extends Schema>(limit: number, schema: FileSchema): Promise<Checked<FileSchema>>;
}
export declare class Tree implements Dir {
    #private;
    readonly root: Root;
    readonly path: string;
    constructor(root: Root, path: string, named: Named);
    /** The directory as a message names it. */
    get name(): string;
    /** The place of the directory in the input of the call. */
    place(at: Path<string>): void;
    /** @see Handle.within */
    within<Returned>(work: () => Returned): Returned;
    /**
     * Each entry stands where the directory stands, the field that named the directory, and so does a
     * refusal met on the way, a system error of a directory below too.
     */
    walk(suffix?: string): AsyncIterable<File>;
}
/** A handle for a path that leaves its root keeps the path as written, so its issue names it. */
export declare const handle: (root: Root, path: string, kind: Kind, named: Named) => Handle;
export declare const tree: (root: Root, path: string, named: Named) => Tree;
/**
 * @param root - the root of the directory
 * @param directory - the directory, relative to the root
 * @param suffix - the end of every name listed, such as `.json`
 * @param named - where the refusals of each entry stand, and the label for an entry
 * @returns each entry directly in the directory whose name ends in the suffix, whatever it is, by
 * name, with its stem; none when the directory is not there
 * @throws a bug refusal, DECLARATION, for a place of the list the allow-list refuses, before the
 * directory is read; a refusal at the root, since no field names the directory of a list: NOT_A_DIRECTORY
 * when anything else stands at the directory's place or on its way, and a system error
 */
export declare function listed(root: Root, directory: string, suffix: string, named: Named): (Handle & {
    stem: string;
})[];
/**
 * @param root - the root of the directory
 * @param rel - the directory, relative to the root
 * @returns the real path of the directory, for a run of a program to link in; adx hands it to no
 * handler
 * @throws a refusal at the root, as for the directory of a list: FILE_NOT_FOUND for a directory that
 * is not there, NOT_A_DIRECTORY when anything else stands at its place or on its way, PATH_OUTSIDE
 * for a path that leaves the root, and a system error; for a root at a fixed path each is a bug
 * of the install
 */
export declare function directoryAt(root: Root, rel: string): string;
/**
 * @param file - the file to read
 * @param limit - the most bytes the file may hold
 * @returns its bytes
 * @throws a refusal FILE_NOT_FOUND, NOT_A_FILE, INPUT_TOO_LARGE, or of a system error
 */
export declare function readBytes(file: Handle, limit: number): Uint8Array<ArrayBufferLike>;
/**
 * Bytes that are no UTF-8 are refused, never turned into U+FFFD, so a text written back by
 * files.update holds what the file held.
 *
 * @param file - the file the bytes came from
 * @param bytes - its bytes
 * @returns its text, a byte order mark kept
 * @throws a refusal STORED_INVALID for bytes that are no UTF-8
 */
export declare function textOf(file: Handle, bytes: Uint8Array): string;
