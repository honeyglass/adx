/**
 * The commands of a tool: the three kinds, the global input, the table and one call of a command.
 *
 * read, list, effect, global, Global, Commands: the kinds of command, the global input, the table.
 * Field, GlobalUse, Entry, Command, Kinds, ReadSpec, ...: the public types of fields and commands.
 * PlanSpec, ApplySpec: the two groups of an effect, plan and apply.
 * placeAll, declarationIssues, runnersIn, isWord: the words, checks, commands and keys of a table.
 * route, listed, commandsIn, unchangedBy, rootValues, commandWords: the command the words of a call
 * name, a group called alone, the refusal of a root's option on a call whose answer no directory
 * changes, and the one reading of the words before a command.
 * Answered, refused, Form, formOf: what a command answers, with its terminal form, and --output.
 * lineStep, LineStep: the form of the command line, a step as a line an agent runs word for word.
 * Runner, runnerOf, Ready, Run: what runs a command, the call ready for its handler, and its run.
 * ADX_OPTIONS, SHARED_OPTIONS: the options adx gives, by name and as `schema` lists them.
 * optionName: the option of a field, its name in kebab case.
 * PAGE_SIZE: the size of the page a list gets when it names none.
 * MISSING_SCHEMAS: what a command without the schema of a result lacks, as the start and the run
 * say it.
 * escaped, oneLine: text escaped for a terminal.
 * After, after, followsOf, stepsOfAfter: the steps after a command or a code, given at the tool,
 * and the check that its function answers a list.
 * aftersMade: every after after() made in the process.
 * unknownCommand, optionBeforeCommand, ...: the codes command/ raises, which `schema` lists.
 *
 * @example import { declarationIssues, route } from '#command';
 */
export type { After } from './after.ts';
export { after, aftersMade, followsOf, stepsOfAfter } from './after.ts';
export { refused } from './answered.ts';
export { optionName } from './argv.ts';
export type { Answered } from './answered.ts';
export { runnerOf } from './command.ts';
export { global } from './global.ts';
export { lineStep } from './line.ts';
export { LineStep } from './line.schema.ts';
export { formOf } from './output.ts';
export type { Form } from './output.ts';
export type { Global } from './global.ts';
export { effect, list, read } from './kinds.ts';
export { commandsIn, commandWords, listed, rootValues, route, unchangedBy } from './route.ts';
export { PAGE_SIZE, MISSING_SCHEMAS } from './limits.ts';
export { escaped, oneLine } from './escape.ts';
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
export type { Ready, Run, Runner } from './runner.ts';
export { declarationIssues, isWord, placeAll, runnersIn } from './table.ts';
export type { Table } from './table.ts';
export type { Command, Entry, ListCommand } from './command.ts';
export type { Kinds } from './kinds.ts';
export type {
  ApplySpec,
  Commands,
  EffectSpec,
  Empty,
  Field,
  GlobalUse,
  ListSpec,
  Obj,
  PlanSpec,
  ReadSpec,
  Values,
} from './types.ts';
