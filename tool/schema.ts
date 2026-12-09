/**
 * adx's own command `schema`: what every command takes, the schemas, actions, codes and limits.
 *
 * namesSchema, schemaAnswer: whether a call names `schema`, and its answer.
 * ADX_CODES: every code adx raises itself, in the order `schema` lists them.
 * schemaTargetOf, knows: the schema or the command a name after `schema` shows, and whether
 * `schema` knows a name.
 *
 * `schema` alone names every command with its input, the schemas, the options adx gives each kind
 * of command, the roots with what each holds, its default location, its variable and option, the remotes by name and their variables,
 * never their values, the programs with the words, the paths and the limits of each, the stored kinds with the version each is written in, what each action
 * asks the caller, adx's own codes followed by every other code made in the process, and the
 * limits a call meets. `schema <command>` shows the input as JSON Schema with what --help shows,
 * and of a list its item and its listing: its key, the fields of its outline and its page size;
 * `schema <name>` shows the schema of that name. Each prints the JSON Schema of the same Zod
 * schema adx checks with, so the two never differ. `schema` comes before the command table, and
 * takes no option: it answers the same in every directory, so the option of a root changes nothing
 * here and is refused as such.
 *
 * @example if (namesSchema(shell, tokens)) return schemaAnswer(shell, tokens);
 */
import {
  commandWords,
  invalidJson,
  missingInput,
  optionBeforeCommand,
  refused,
  repeatedOption,
  rootValues,
  runnersIn,
  SHARED_OPTIONS,
  unchangedBy,
  unexpectedArgument,
  unexpectedValue,
  unknownCommand,
  unknownOption,
} from '#command';
import type { Answered, Runner } from '#command';
import {
  accessRefused,
  codesMade,
  declaration,
  exitCodeOf,
  factsOf,
  fileNotFound,
  inputTooLarge,
  internalError,
  invalidInput,
  missingValue,
  movable,
  networkFailed,
  notInList,
  serverBusy,
  serverRefused,
  storedInvalid,
  systemRefused,
  urlNotAllowed,
} from '#core';
import {
  alreadyExists,
  descriptionOf,
  notADirectory,
  notAFile,
  pathOutside,
  pathRefused,
  rootNotFound,
  rootOptions,
  shownLocation,
} from '#files';
import type { Step, Token } from '#core';
import { envMissing, nameOf, variablesOf } from '#remote';
import { declaredOf, shownOf } from '#program';
import { jsonSchemaOf } from '#schemas';
import { newerVersion } from '#stored';
import type { Shell } from './tool.ts';
import { ACTIONS, LIMITS, SCHEMA_COMMAND } from './limits.ts';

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

/**
 * The words are read as `route` reads them, so the value of a root option is no word.
 *
 * @returns whether the first word of the call is `schema`
 */
export const namesSchema = (shell: Shell, tokens: readonly Token[]) =>
  commandWords(
    tokens,
    movable(rootOptions(shell.roots)).map(({ name }) => name),
  )[0] === SCHEMA_COMMAND;

/**
 * @param shell - what the call reads of the tool
 * @param tokens - every token of the call
 * @returns the answer of `schema`, or the refusal of an option or of a name it does not know
 */
export function schemaAnswer(shell: Shell, tokens: readonly Token[]): Answered {
  const every: Step = {
    description: 'shows every command and its input',
    command: `${shell.name} schema`,
  };
  const roots = movable(rootOptions(shell.roots)).map(({ name }) => name);
  const [option, ...more] = optionIssues(tokens, every, roots);
  if (option !== undefined) return refused([option, ...more]);
  const name = commandWords(tokens, roots).slice(1).join(' ');
  if (name === '') return answer(overviewOf(shell));
  const target = schemaTargetOf(shell, name);
  if (target === undefined) return refused([unknownName(name, every)]);
  if (target.schema !== undefined) return answer({ schema: jsonSchemaOf(target.schema, 'input') });
  return answer(commandSchemaOf(target.runner));
}

/**
 * Where a schema and a group share a word, the word names the schema, since a group has no schema
 * of its own and each of its commands has more words.
 *
 * @param shell - what the call reads of the tool
 * @param name - a schema, or a command by its words, such as `profile set`
 * @returns the schema or the command, or undefined for a name `schema` does not know
 */
export function schemaTargetOf(shell: Shell, name: string) {
  const schema = Object.hasOwn(shell.schemas, name) ? shell.schemas[name] : undefined;
  if (schema !== undefined) return { schema };
  const runner = [...runnersIn(shell.commands)].find(listed => listed.name === name);
  return runner === undefined ? undefined : { runner };
}

/** @returns whether `schema` of the tool shows the name, for a step to it */
export const knows = (shell: Shell) => (name: string) => schemaTargetOf(shell, name) !== undefined;

function overviewOf(shell: Shell) {
  const commands = [...runnersIn(shell.commands)].map(runner => ({
    command: `${shell.name} ${runner.name}`,
    description: runner.description,
    input: jsonSchemaOf(runner.input, 'input'),
  }));
  const actions = Object.fromEntries(
    ACTIONS.map(([action, description]) => [
      action,
      { exitCode: exitCodeOf({ ok: false, action }), description },
    ]),
  );
  const roots = shell.roots.map(root => {
    const [{ variable } = {}] = rootOptions([root]);
    return {
      root: root.name,
      description: descriptionOf(root),
      location: shownLocation(root, shell.name),
      ...(variable === undefined ? {} : { variable, option: `--${root.name}` }),
    };
  });
  const remotes = shell.remotes.flatMap(remote => nameOf(remote) ?? []);
  const variables = shell.remotes.flatMap(variablesOf);
  const programs = shell.programs.flatMap(program => {
    const declared = declaredOf(program);
    return declared === undefined ? [] : [shownOf(declared)];
  });
  const stored = shell.stored.map(({ name, version }) => ({ name, version }));
  const codes = codesOf();
  const schemas = Object.keys(shell.schemas);
  return {
    commands,
    schemas,
    options: SHARED_OPTIONS,
    roots,
    remotes,
    variables,
    programs,
    stored,
    actions,
    codes,
    limits: LIMITS,
  };
}

// adx's own codes first, then each other name code() made in the process, as its first code()
// made it.
function codesOf() {
  const codes = [...ADX_CODES, ...codesMade()].map(factsOf);
  return codes.filter((facts, i) => codes.findIndex(other => other.code === facts.code) === i);
}

function commandSchemaOf(runner: Runner) {
  const { command, description, ...facts } = runner.schemaFacts();
  const output = runner.output();
  const item = runner.item();
  return {
    command,
    description,
    input: jsonSchemaOf(runner.input, 'input'),
    ...facts,
    ...(item === undefined ? {} : { item: jsonSchemaOf(item, 'output') }),
    ...(output === undefined ? {} : { output: jsonSchemaOf(output, 'output') }),
  };
}

const answer = (result: unknown): Answered => ({ answer: { ok: true, result } });

// `schema` answers the same in every directory, so the option of a root changes nothing here.
function optionIssues(tokens: readonly Token[], every: Step, roots: readonly string[]) {
  const values = rootValues(tokens, roots);
  return tokens.flatMap((token, index) => {
    if (token.kind === 'positional') return [];
    const value = values.has(index + 1) ? tokens[index + 1] : undefined;
    const issue = roots.includes(pathOf(token))
      ? unchangedBy(token, value, `${every.command}`)
      : unknownOption.at(pathOf(token), `schema takes no option ${rawOf(token)}`);
    return [issue.command(every)];
  });
}

const unknownName = (name: string, every: Step) =>
  unknownCommand
    .issue(`${every.command} knows no ${name}: it shows a command or a schema`)
    .command(every);

const rawOf = (token: Token) => (token.kind === 'option' ? token.rawName : '--');

const pathOf = (token: Token) => (token.kind === 'option' ? token.name : '--');
