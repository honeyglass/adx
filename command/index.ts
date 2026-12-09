/**
 * The commands of a tool: the three kinds, the global input, the table and one call of a command.
 *
 * read, list, effect, global: the kinds of command, and the input every command shares.
 * Global, Commands: the global input as a value, and the table a tool lists its commands in.
 * Field, GlobalUse: the public types of fields and of the global input.
 * Entry, Command, ListCommand, Kinds, ReadSpec, ListSpec, EffectSpec, Values: the public types of
 * a command, of the three kinds and of what each takes.
 * placeAll, declarationIssues, runnersIn, isWord: the words of each command, the setup checked at
 * every call, the commands a table lists, and a key that is one word.
 * route, listed, commandsIn, unchangedBy, rootValues, commandWords: the command the words of a call
 * name, a group called alone, the refusal of a root's option where no directory changes the answer,
 * and the one reading of the words before a command.
 * Answered, refused: what a command answers, with its terminal form.
 * Form, formOf: --output, the form of the answer every call can force.
 * Runner, runnerOf, Ready, Run: what runs a command, the call ready for its handler, and its run.
 * ADX_OPTIONS, SHARED_OPTIONS: every option adx gives some command, which no root may be named
 * like, and the same with what each does and the commands it goes to, for `schema`.
 * PAGE_SIZE: the size of the page a list gets when it names none.
 * escaped, oneLine: text escaped for a terminal.
 * LONG_LIST, LARGE_OUTPUT, largeness: when an answer is a long list or a large document.
 * After, after, followsOf: the steps after a command, given at the tool.
 * unknownCommand, optionBeforeCommand, unknownOption, unexpectedArgument, unexpectedValue,
 * repeatedOption, invalidJson, missingInput: the codes command/ raises, which `schema` lists.
 *
 * @example import { declarationIssues, route } from '#command';
 */
export type { After } from './after.ts';
export { after, followsOf } from './after.ts';
export { refused } from './answered.ts';
export type { Answered } from './answered.ts';
export { runnerOf } from './command.ts';
export { global } from './global.ts';
export { formOf } from './output.ts';
export type { Form } from './output.ts';
export type { Global } from './global.ts';
export { effect, list, read } from './kinds.ts';
export { commandsIn, commandWords, listed, rootValues, route, unchangedBy } from './route.ts';
export { LARGE_OUTPUT, LONG_LIST, PAGE_SIZE } from './limits.ts';
export { escaped, oneLine } from './escape.ts';
export { largeness } from './large.ts';
export {
  invalidJson,
  missingInput,
  optionBeforeCommand,
  repeatedOption,
  unexpectedArgument,
  unexpectedValue,
  unknownCommand,
  unknownOption,
} from './issues.ts';
export { ADX_OPTIONS, SHARED_OPTIONS } from './runner.ts';
export type { Ready, Run, Runner, Scene } from './runner.ts';
export { declarationIssues, isWord, placeAll, runnersIn } from './table.ts';
export type { Table } from './table.ts';
export type { Command, Entry, ListCommand } from './command.ts';
export type { Kinds } from './kinds.ts';
export type {
  Commands,
  EffectSpec,
  Empty,
  Field,
  GlobalUse,
  InvokeOptions,
  ListSpec,
  Obj,
  ReadSpec,
  Values,
} from './types.ts';
