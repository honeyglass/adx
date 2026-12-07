import type { Issue, PathError, Root } from '../core/index.ts';
/**
 * @param error - the system error, with the path it met
 * @param root - the root of the file or directory in use
 * @param chosen - whether the caller chose the path, by a path field or a directory below it
 * @param written - the path as the handle names it: a path outside the root stays as the caller
 * wrote it, since the disk names it by the real place the way reached
 * @returns the issue, at the root when the error met the directory of the root or one above it
 */
export declare function systemIssue(error: PathError, root: Root, chosen: boolean, written: string | undefined): Issue;
