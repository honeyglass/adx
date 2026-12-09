/**
 * The codes adx raises itself, with their actions and hints, as the guide lists adx's own codes.
 *
 * unknownCommand, optionBeforeCommand: a word that is no command, and an option before one.
 * unknownOption, unexpectedArgument: an option the command does not take, and a stray argument.
 * missingValue, unexpectedValue, repeatedOption: an option without its value, a boolean with
 * one, and a field given twice.
 * invalidJson, missingInput, inputTooLarge: a --input that holds no JSON object, a --input - with
 * nothing piped in, and stdin past its limit.
 * notInList, notInListAt: a value outside the list of its option, and its issue at a field.
 * invalidInput: an input that fails the schema of its command.
 * pathOutside, fileNotFound, notAFile, notADirectory, alreadyExists: a path out of its root, a
 * missing file, an entry of the wrong kind, and a file a write would replace without --replace.
 * pathRefused: a path the caller chose that the system refuses, for a right, a directory or a
 * read-only place.
 * urlNotAllowed: a URL of a request that adx does not send to.
 * rootNotFound, storedInvalid: a root that is not there, and a file that fails its schema.
 * newerVersion: a stored file of a newer version than the tool reads.
 * envMissing: an environment variable the tool reads, such as its token, that is not set.
 * declaration: a declaration of the tool that is wrong in a way the compiler cannot see.
 * systemRefused, networkFailed, serverBusy, accessRefused, serverRefused: an error nobody mapped.
 * internalError: any other error, a bug.
 * ADX_CODES: every code above, in the order `schema` lists them.
 *
 * @example return refusedWith([unknownCommand.issue(`hello has no command ${word}`)], NOTHING_CHANGED);
 */
import { code } from './code.ts';
import type { Path } from './issue.ts';

export const unknownCommand = code('UNKNOWN_COMMAND', 'fix', 'Use a command the tool lists');

export const optionBeforeCommand = code(
  'OPTION_BEFORE_COMMAND',
  'fix',
  'Put the command first, then the options',
);

export const unknownOption = code('UNKNOWN_OPTION', 'fix', 'Use an option the command lists');

export const invalidInput = code(
  'INVALID_INPUT',
  'fix',
  'Pass the input the schema of the command shows',
);

export const unexpectedArgument = code(
  'UNEXPECTED_ARGUMENT',
  'fix',
  'Remove the argument, or pass it as the value of an option',
);

export const missingValue = code('MISSING_VALUE', 'fix', 'Give the option a value');

export const unexpectedValue = code(
  'UNEXPECTED_VALUE',
  'fix',
  'Give the boolean option without a value',
);

export const repeatedOption = code(
  'REPEATED_OPTION',
  'fix',
  'Give each field once, as an option or in --input',
);

export const invalidJson = code('INVALID_JSON', 'fix', 'Pass --input one JSON object');

export const missingInput = code(
  'MISSING_INPUT',
  'fix',
  'Pipe the JSON object into stdin, or pass it after --input',
);

export const inputTooLarge = code('INPUT_TOO_LARGE', 'fix', 'Pass a smaller input');

export const notInList = code('NOT_IN_LIST', 'fix', 'Use a value the list answers');

/**
 * An enum and a source of `values` both refuse a value with it, so both say it alike.
 *
 * @param path - the field, and the index of the value when the field holds a list
 * @param value - the value as the call gave it
 * @returns the issue, which names the value as JSON
 */
export const notInListAt = (path: Path<string>, value: unknown) =>
  notInList.at(path, `${JSON.stringify(value)} is not in the list of ${path[0]}`);

export const pathOutside = code(
  'PATH_OUTSIDE',
  'fix',
  'Name a path inside the directory of the root',
);

export const fileNotFound = code('FILE_NOT_FOUND', 'fix', 'Name a file that exists');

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

export const urlNotAllowed = code(
  'URL_NOT_ALLOWED',
  'fix',
  'Give a value that names one item, and an http or https URL for the server',
);

export const rootNotFound = code(
  'ROOT_NOT_FOUND',
  'ask',
  'Ask the person for the directory: the one the message names is not there',
);

export const envMissing = code(
  'ENV_MISSING',
  'ask',
  'Ask the person to set the environment variable the message names',
);

export const storedInvalid = code(
  'STORED_INVALID',
  'ask',
  'Ask the person to fix the file the message names',
);

export const newerVersion = code(
  'NEWER_VERSION',
  'ask',
  'Ask the person to update the tool, which reads an older version of the data',
);

export const declaration = code(
  'DECLARATION',
  'bug',
  'Stop and tell the person: the declaration of the tool is wrong where the message says',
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

/** In the order of the guide's list of adx's codes: those of action fix, then ask, retry, bug. */
export const ADX_CODES = [
  unknownCommand,
  optionBeforeCommand,
  unknownOption,
  unexpectedArgument,
  unexpectedValue,
  repeatedOption,
  missingValue,
  missingInput,
  invalidJson,
  inputTooLarge,
  invalidInput,
  notInList,
  pathOutside,
  fileNotFound,
  notAFile,
  notADirectory,
  alreadyExists,
  pathRefused,
  urlNotAllowed,
  rootNotFound,
  envMissing,
  systemRefused,
  accessRefused,
  serverRefused,
  newerVersion,
  storedInvalid,
  networkFailed,
  serverBusy,
  declaration,
  internalError,
];
