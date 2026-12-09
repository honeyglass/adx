/**
 * The codes of files/, which only it and the doors raise, with their actions and hints.
 *
 * pathOutside, notAFile, notADirectory, alreadyExists: a path out of its root, an entry of the
 * wrong kind, and a file a write would replace without --replace.
 * pathRefused: a path the caller chose that the system refuses, for a right, a directory or a
 * read-only place.
 * rootNotFound: a root that is not there.
 *
 * @example return pathOutside.issue(`${name} leads out of the root ${root.name}`);
 */
import { code } from '#core';

export const pathOutside = code(
  'PATH_OUTSIDE',
  'fix',
  'Name a path inside the directory of the root',
);

/**
 * Both stand for a path the caller names and for an entry the tool keeps. One code keeps one
 * action, so the action is that of the caller's path, and the hint names the person for the
 * tool's entry.
 */
export const notAFile = code(
  'NOT_A_FILE',
  'fix',
  'Name a regular file; a link, a directory or a special file the tool keeps there is for the person to replace',
);

export const notADirectory = code(
  'NOT_A_DIRECTORY',
  'fix',
  'Name a directory reached through directories only; a link, a file or a special file the tool keeps where a directory must be is for the person to replace',
);

/** Its issues say per file whether --replace helps, since a command may not take it. */
export const alreadyExists = code(
  'ALREADY_EXISTS',
  'fix',
  'Add --replace to replace the file, or pick another name',
);

/** Only for a path the caller chose; the same error at a file of the tool is SYSTEM_REFUSED. */
export const pathRefused = code(
  'PATH_REFUSED',
  'fix',
  'Pass another path, or ask the person for the rights on this one',
);

export const rootNotFound = code(
  'ROOT_NOT_FOUND',
  'ask',
  'Ask the person for the directory: the one the message names is not there',
);
