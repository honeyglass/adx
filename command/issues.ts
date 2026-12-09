/**
 * The codes of command/, which only it and the doors raise, with their actions and hints.
 *
 * unknownCommand, optionBeforeCommand: a word that is no command, and an option before one.
 * unknownOption, unexpectedArgument: an option the command does not take, and a stray argument.
 * unexpectedValue, repeatedOption: a boolean with a value, and a field given twice.
 * invalidJson, missingInput: a --input that holds no JSON object, and a --input - with nothing
 * piped in.
 *
 * @example return refused(invalidJson.at('input', `${source} holds no JSON object`));
 */
import { code } from '#core';

export const unknownCommand = code('UNKNOWN_COMMAND', 'fix', 'Use a command the tool lists');

export const optionBeforeCommand = code(
  'OPTION_BEFORE_COMMAND',
  'fix',
  'Put the command first, then the options',
);

export const unknownOption = code('UNKNOWN_OPTION', 'fix', 'Use an option the command lists');

export const unexpectedArgument = code(
  'UNEXPECTED_ARGUMENT',
  'fix',
  'Remove the argument, or pass it as the value of an option',
);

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
