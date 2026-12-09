/**
 * The constants of files/.
 *
 * FILE_MODE, DIRECTORY_MODE: the modes of a new file and of a directory adx makes.
 * CHANGES_LIMIT: how many entries each list of changes holds.
 * CHANGES_BYTES: the largest old file a replace reads for its changes.
 * NAME_BYTES: the longest name of a file or directory a path may hold.
 * CHOSEN_ERRORS: the errors of a path the caller can change by passing another one.
 * ENTRY_WORDS, SYMLOOP_MAX: what an entry is called in a message, and the most links a walk
 * follows.
 * SHIPPED_HINT: the hint of a file the tool ships that is missing or wrong.
 * SCHEME: the form of a value that is an address, not a file.
 * WRITABLE: the values of `readOnly` that let a root take a write.
 *
 * @example const mode = options.mode ?? FILE_MODE;
 */
import type { Entry } from '#core';

/** Only the person reads a file of a root, unless the author names another mode. */
export const FILE_MODE = 0o600;

export const DIRECTORY_MODE = 0o700;

/** Twenty: enough to see what a replace loses, few enough to read; `more` counts the rest. */
export const CHANGES_LIMIT = 20;

/** One MiB: an old file up to it is read for its changes; a larger one changes as a whole. */
export const CHANGES_BYTES = 1_048_576;

/** The longest name most file systems hold, in bytes: ext4, APFS and NTFS (in UTF-16 units). */
export const NAME_BYTES = 255;

/**
 * The errors of a path the caller can change by passing another one: a missing right (EACCES,
 * EPERM), a missing directory (ENOENT, ENOTDIR) and a read-only file system (EROFS). A definition,
 * from the error numbers of POSIX, IEEE Std 1003.1-2024, <errno.h>. Every other error, such as a
 * full disk, is for the person.
 */
export const CHOSEN_ERRORS = new Set(['EACCES', 'EPERM', 'ENOENT', 'ENOTDIR', 'EROFS']);

/** What an entry is called in a message; `other` is a pipe, a socket or a device. */
export const ENTRY_WORDS: Record<Entry, string> = {
  file: 'a file',
  directory: 'a directory',
  link: 'a link',
  other: 'a special file',
};

/**
 * The most links the walk into a root follows: SYMLOOP_MAX of POSIX, `<limits.h>`, a definition.
 * Systems set it themselves, 32 on macOS and 40 on Linux; the walk takes the smaller, so it never
 * takes a way that one of them refuses.
 */
export const SYMLOOP_MAX = 32;

export const SHIPPED_HINT =
  'Stop and tell the person: the files the tool ships are missing or wrong, so its install is broken';

/**
 * A scheme, by RFC 3986, section 3.1, with the `//` of an authority after its colon: a value of
 * that form is an address, so a file whose name holds a colon, such as `a:b.txt`, stays a file.
 */
export const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;

/** The values of `readOnly` that let a root take a write. */
export const WRITABLE: readonly unknown[] = [undefined, false];
