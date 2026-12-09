/**
 * A system error at a file or a directory of a root, as the issue adx answers for it.
 *
 * systemIssue: SYSTEM_REFUSED, or PATH_REFUSED at a path the caller chose, its message naming the
 * path as adx shows it, relative to its root.
 *
 * A handler gets no path of a root, so the message never holds the directory of the root: a path
 * below it stands relative to it, and the directory itself, or one above it, by the name of the
 * root, at the root. The call then ends the message with the directory where the answer is written.
 * The caller's own absolute path that leads nowhere inside the root stands as the caller wrote
 * it.
 *
 * @example const issue = systemIssue(pathErrorOf(error), home, true, '/Users/ada/notes/a.md');
 */
import { shown, trySync$ } from '@honeyglass/utils/ts';
import { atRoot, pathRefused, systemRefused } from '../core/index.ts';
import type { Issue, PathError, Root } from '../core/index.ts';
import { located } from './located.ts';

/**
 * The errors of a path the caller can change by passing another one: a missing right (EACCES,
 * EPERM), a missing directory (ENOENT, ENOTDIR) and a read-only file system (EROFS). A definition,
 * from the error numbers of POSIX, IEEE Std 1003.1-2024, <errno.h>. Every other error, such as a
 * full disk, is for the person.
 */
const CHOSEN_ERRORS = new Set(['EACCES', 'EPERM', 'ENOENT', 'ENOTDIR', 'EROFS']);

/**
 * @param error - the system error, with the path it met
 * @param root - the root of the file or directory in use
 * @param chosen - whether the caller chose the path, by a path field or a directory below it
 * @param written - the path as the handle names it: a path outside the root stays as the caller
 * wrote it, since the disk names it by the real place the way reached
 * @returns the issue, at the root when the error met the directory of the root or one above it
 */
export function systemIssue(
  error: PathError,
  root: Root,
  chosen: boolean,
  written: string | undefined,
): Issue {
  const where = whereIn(root, error.path);
  const failed = (what: string) => `${error.syscall} of ${what} failed with ${error.code}`;
  if (where.at === 'root') {
    return atRoot(systemRefused.issue(failed(`the directory of the root ${root.name}`)), root);
  }
  if (where.at === 'above') {
    return atRoot(systemRefused.issue(failed(`a directory above the root ${root.name}`)), root);
  }
  const code = chosen && CHOSEN_ERRORS.has(error.code) ? pathRefused : systemRefused;
  return code.issue(failed(shown(where.at === 'below' ? where.rel : (written ?? error.path))));
}

type Where = { at: 'below'; rel: string } | { at: 'root' | 'above' | 'outside' };

// The real directory first, since the disk names a path by it; then the directory as the call has it,
// for a root that is not there yet. A root that cannot be found holds no path.
function whereIn(root: Root, path: string): Where {
  const { disk } = located();
  const found = trySync$(() => located().directoryOf(root).directory);
  if (found.error !== null) return { at: 'outside' };
  const real = trySync$(() => disk.real(found.data));
  const directories = [real.error === null ? real.data : undefined, found.data].filter(
    (directory): directory is string => directory !== undefined,
  );
  for (const directory of directories) {
    if (disk.within(path, directory) === false) continue;
    const rel = disk.relative(directory, path);
    return rel === '' ? { at: 'root' } : { at: 'below', rel };
  }
  return directories.some(directory => disk.within(directory, path))
    ? { at: 'above' }
    : { at: 'outside' };
}
