import { code } from '#core';

export const pathOutside = code(
  'PATH_OUTSIDE',
  'fix',
  'Name a path inside the directory of the root',
);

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

export const alreadyExists = code(
  'ALREADY_EXISTS',
  'fix',
  'Add --replace to replace the file, or pick another name',
);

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
