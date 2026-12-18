import { Issue } from '#core';
import type { Entry, Root } from '#core';
/** `path` is undefined when nothing stands there; it lies in the real directory, its end not followed. */
export type Found = {
    rel: string;
    path: string;
    entry: Entry;
} | {
    rel: string;
    path: undefined;
};
/** `entry` is what the write replaces; `directories` the directories it makes first, from the top down. */
export type Target = {
    rel: string;
    path: string;
    entry: 'file' | 'link' | undefined;
    directories: string[];
};
/**
 * @param root - the root of the path
 * @param rel - the path as the caller or the author wrote it
 * @param name - the path as a message names it, such as "The CV cvs/jane.json"
 * @param chosen - whether the caller chose the path, which may then be absolute
 * @returns what stands there, or PATH_OUTSIDE, or NOT_A_DIRECTORY for a way through what is no directory
 * @throws a refusal of a root that is not there, or of a system error
 */
export declare function found(root: Root, rel: string, name: string, chosen: boolean): Found | Issue;
/**
 * @param root - the root of the path
 * @param rel - the path of the file to write
 * @param name - the path as a message names it
 * @param chosen - whether the caller chose the path, which may then be absolute
 * @returns the place of the file, or PATH_OUTSIDE, NOT_A_DIRECTORY or NOT_A_FILE
 * @throws a refusal of a root that is not there, or of a system error
 */
export declare function target(root: Root, rel: string, name: string, chosen: boolean): Target | Issue;
/**
 * @param root - the root of the path
 * @param rel - a path of the input
 * @param kind - what the field takes: a file to read, a file to write, or a directory
 * @param name - the path as a message names it
 * @returns the issue of the path, or undefined when it names what the field takes
 */
export declare function kindIssue(root: Root, rel: string, kind: 'in' | 'out' | 'dir', name: string): Issue<string> | undefined;
/**
 * @param root - the root of the path
 * @param name - the path as a message names it
 * @returns FILE_NOT_FOUND, its message naming the root
 */
export declare const notFound: (root: Root, name: string) => Issue<never>;
/**
 * @param name - the path as a message names it
 * @param entry - what stands there instead of a regular file
 * @returns NOT_A_FILE, its message naming what stands there
 */
export declare const noFile: (name: string, entry: Entry) => Issue<never>;
/**
 * @param name - the path as a message names it
 * @param entry - what stands there instead of a directory
 * @returns NOT_A_DIRECTORY, its message naming what stands there
 */
export declare const noDirectory: (name: string, entry: Entry) => Issue<never>;
/**
 * @param at - what a function of this file answered
 * @returns the result
 * @throws its issue as a refusal; nothing was changed, since files change only after plan
 */
export declare function openedOrThrown<Value>(at: Value | Issue): Value;
/**
 * A system error of the disk, such as a directory without the right to read it, is the person's.
 *
 * @param work - reads of the disk before anything is written
 * @returns what the work answers
 * @throws its refusal as it came, and any other error as a refusal that changed nothing
 */
export declare function readOrThrown<Returned>(work: () => Returned): Returned;
/**
 * An absolute path the caller chose, as adx names it: relative to its root, as every other path
 * of the root. Only naming: the path is checked where it is opened, and this relative form leads
 * to the same place. It stays as written while no call runs, for a path outside the root, and
 * when the disk refuses the way, so the check names the refusal.
 *
 * @param root - the root of the path
 * @param rel - the path as the caller wrote it
 * @param write - whether the path is the target of a write, which follows no link at its end
 * @returns the path relative to the root, or as written
 */
export declare function chosenRel(root: Root, rel: string, write: boolean): string;
/**
 * A field of several roots: a relative path counts from the first root, as for a field of one,
 * and one whose `..` leads out of it is taken from the real place of its directory, as an absolute
 * path, so `..` steps where the system steps and the path may lead into a later root. An
 * absolute path belongs to the first root its way leads into, by the walk every absolute path
 * takes, with its rules for links. While no call runs, or when the path lies in none, the first
 * root takes it, whose use then refuses it.
 *
 * @param roots - the roots of the field, in their order
 * @param rel - the path as the caller wrote it
 * @returns the root the path lies in, with the path for it; 'unplaced' for a `..` out of a first
 * root the call has no directory for, whose refusal its use answers; undefined for a path in none
 */
export declare function rootIn(roots: readonly [Root, ...Root[]], rel: string): "unplaced" | {
    root: Root<boolean>;
    path: string;
} | undefined;
/**
 * @param root - the root of the path
 * @param rel - the path relative to the root
 * @returns the path from `/` through the directory of the root, or undefined while no call runs or
 * when the call cannot find the directory
 */
export declare function absoluteIn(root: Root, rel: string): string | undefined;
/**
 * A write follows no link at its end, whatever field named the file, so the path as the caller
 * wrote it is walked again as a write, at the write.
 *
 * @param root - the root of the path
 * @param rel - the path as the caller wrote it
 * @param name - the path as a message names it
 * @returns PATH_OUTSIDE when that way does not lead into the root, else undefined
 * @throws a refusal of a system error on the way
 */
export declare function writeIssue(root: Root, rel: string, name: string): Issue<never> | undefined;
/**
 * @param rel - a path relative to its root
 * @returns the path cleaned, `.` and empty parts left out and `..` taken back, or the path as
 * written when it leaves its root, so its issue names it
 */
export declare function cleaned(rel: string): string;
