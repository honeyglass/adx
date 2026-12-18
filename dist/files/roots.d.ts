import type { Disk, Issue } from '#core';
import type { Root, RootOption, RootSource } from '#core';
/**
 * `location` is the directory as the author writes it, absolute or with `~`; `path` the fixed directory
 * of a root that only reads, such as one a package ships, as text or as a file URL.
 */
export type Place = {
    kind: 'env';
    variable: string;
    location: string | undefined;
} | {
    kind: 'marker';
    file: string;
} | {
    kind: 'cwd';
} | {
    kind: 'fixed';
    path: string | URL;
};
/**
 * A directory the person can move with a variable. Without a location, the directory is `~/.<tool name>`,
 * such as `~/.hello`; a second argument sets a location of its own.
 */
export declare function envDir(variable: string, location?: string): RootSource;
export declare function marker(file: string): RootSource;
export declare const cwd: RootSource;
/**
 * A root from `envDir` also takes an option named after the root, such as `--home`, which wins
 * over the variable. The option cannot be switched off. `description` and `readOnly` are kept as they
 * came: the start checks refuse a root without `description`, and a `readOnly` that is no boolean. A
 * fixed path is a directory no call moves, so it takes no option, and only a root that only reads
 * takes one: the start checks refuse it otherwise. A file URL from import.meta.url names a fixed
 * path with no name only Node declares, and the disk of the call turns it into the path. The type
 * of the root says whether it only reads, so a run of a program takes a directory of no other root
 * and cannot change one the tool writes.
 *
 * @example const files = root('files', envDir('NOTES_FILES', '~'), { description, readOnly: true });
 * @example const assets = root('assets', new URL('../assets', import.meta.url), { description, readOnly: true });
 */
export declare function root<RootName extends string, const ReadOnly extends boolean = false>(name: RootName, from: RootSource, options: {
    description: string;
    readOnly?: ReadOnly;
}): Root<ReadOnly> & {
    readonly name: RootName;
};
export declare function root<RootName extends string>(name: RootName, from: string | URL, options: {
    description: string;
    readOnly: true;
}): Root<true> & {
    readonly name: RootName;
};
/**
 * An allow-list: a root takes a write only when `readOnly` is left out or `false`. Any other
 * value only reads, and the start checks refuse one that is no boolean.
 *
 * @returns whether adx stages no write into the root
 */
export declare const isReadOnly: (root: Root) => boolean;
/** @returns the DECLARATION of a root whose `readOnly` is neither absent nor a boolean */
export declare function readOnlyIssue(root: Root): Issue | undefined;
/**
 * An allow-list: a fixed path is taken only as fixedPathOf takes it, and only for a root whose
 * `readOnly` is `true`, since adx writes into no directory of a package.
 *
 * @returns the DECLARATION of a root at a fixed path that fixedPathOf refuses or that may be
 * written
 */
export declare function fixedIssue(root: Root, disk: Disk): Issue | undefined;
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
export declare function fixedPathOf(root: Root, from: string | URL, disk: Disk): string | Issue;
/**
 * A definition, from POSIX: NUL ends every path, so a marker that holds one names no file the
 * search could find.
 *
 * @returns the DECLARATION of a root whose marker holds a NUL
 */
export declare function markerIssue(root: Root): Issue | undefined;
/**
 * The same definition for the location of a root from envDir.
 *
 * @returns the DECLARATION of a root whose location holds a NUL
 */
export declare function locationIssue(root: Root): Issue | undefined;
/** @returns what the root holds, or undefined for a root made without it or not by adx */
export declare const descriptionOf: (root: Root) => string | undefined;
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
export declare function shownLocation(root: Root, tool: string): string | undefined;
/**
 * A root from envDir takes an option of its name, which wins over its variable.
 *
 * @param roots - the roots of a tool
 * @returns each root by its name, with its variable when it is a root from envDir
 */
export declare const rootOptions: (roots: readonly Root[]) => RootOption[];
/** @returns where the root lies, or undefined for a value adx did not make */
export declare const placeOf: (value: object) => Place | undefined;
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
export declare function shippedIssue(root: Root, issue: Issue): Issue<string>;
/** @returns whether the root lies where the working directory is: a marker and cwd */
export declare const followsCwd: (root: Root) => boolean;
