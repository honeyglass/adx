import type { Entry } from '#core';

export const FILE_MODE = 0o600;

export const DIRECTORY_MODE = 0o700;

export const CHANGES_LIMIT = 20;

export const CHANGES_BYTES = 1_048_576;

export const NAME_BYTES = 255;

// A definition: error numbers of POSIX, <errno.h>, that another path of the caller can avoid.
export const CHOSEN_ERRORS = new Set(['EACCES', 'EPERM', 'ENOENT', 'ENOTDIR', 'EROFS']);

export const ENTRY_WORDS: Record<Entry, string> = {
  file: 'a file',
  directory: 'a directory',
  link: 'a link',
  other: 'a special file',
};

// A definition: SYMLOOP_MAX of POSIX, <limits.h>; 32 on macOS and 40 on Linux, so the smaller.
export const SYMLOOP_MAX = 32;

export const SHIPPED_HINT =
  'Stop and tell the person: the files the tool ships are missing or wrong, so its install is broken';

export const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;

export const WRITABLE: readonly unknown[] = [undefined, false];
