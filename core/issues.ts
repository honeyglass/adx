import { code } from './code.ts';
import type { Path } from './issue.ts';
import { DECLARATION_FACTS } from './limits.ts';

export const invalidInput = code(
  'INVALID_INPUT',
  'fix',
  'Pass the input the schema of the command shows',
);

export const missingValue = code('MISSING_VALUE', 'fix', 'Give the option a value');

export const inputTooLarge = code('INPUT_TOO_LARGE', 'fix', 'Pass a smaller input');

export const notInList = code('NOT_IN_LIST', 'fix', 'Use a value the list answers');

export const notInListAt = (path: Path<string>, value: unknown) =>
  notInList.at(path, `${JSON.stringify(value)} is not in the list of ${path[0]}`);

export const fileNotFound = code('FILE_NOT_FOUND', 'fix', 'Name a file that exists');

export const urlNotAllowed = code(
  'URL_NOT_ALLOWED',
  'fix',
  'Give a value that names one item, and an http or https URL for the server',
);

export const storedInvalid = code(
  'STORED_INVALID',
  'ask',
  'Ask the person to fix the file the message names',
);

export const declaration = code(
  DECLARATION_FACTS.code,
  DECLARATION_FACTS.action,
  DECLARATION_FACTS.hint,
);

export const systemRefused = code(
  'SYSTEM_REFUSED',
  'ask',
  'Ask the person to fix the file or the disk the message names',
);

export const networkFailed = code('NETWORK_FAILED', 'retry', 'Call again in a minute');

export const serverBusy = code('SERVER_BUSY', 'retry', 'Call again in a minute');

export const accessRefused = code('ACCESS_REFUSED', 'ask', 'Ask the person for access');

export const serverRefused = code(
  'SERVER_REFUSED',
  'ask',
  'Ask the person: the server refused the request',
);

export const internalError = code(
  'INTERNAL_ERROR',
  'bug',
  'Stop and tell the person: the tool has a bug, and stderr names the error',
);
