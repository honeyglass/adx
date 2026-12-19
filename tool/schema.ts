/**
 * The command `schema` of adx: what every command takes, the schemas, actions, codes and limits.
 *
 * namesSchema, schemaAnswer: whether a call names `schema`, and its answer.
 * helpAnswer: the answer of --help, which is the answer of `schema <command>`.
 * ADX_CODES: every code adx raises itself, in the order `schema` lists them.
 * schemaTargetOf, knows: the schema or the command a name after `schema` shows, and whether
 * `schema` knows a name.
 * infoOf: the name, version, description and skill the start answer and `schema` begin with.
 *
 * Each form of `schema` prints the JSON Schema of the same Zod schema adx checks with, so the two
 * never differ. `schema` comes before the command table, and takes no option: it answers the same
 * in every directory, so the option of a root changes nothing here and is refused as such.
 *
 * @example if (namesSchema(spec, tokens)) return schemaAnswer(spec, tokens);
 */
import {
  commandWords,
  invalidJson,
  LineStep,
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
  callStep,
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
  SCHEMA_COMMAND,
  serverBusy,
  serverRefused,
  storedInvalid,
  successAnswer,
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
import type { Token } from '#core';
import { envMissing, nameOf, variablesOf } from '#remote';
import { declaredOf, shownOf } from '#program';
import { jsonSchemaOf } from '#schemas';
import { newerVersion } from '#stored';
import type { ResolvedSpec } from './tool.ts';
import { ACTIONS, LIMITS } from './limits.ts';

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
export const namesSchema = (spec: ResolvedSpec, tokens: readonly Token[]) =>
  commandWords(
    tokens,
    movable(rootOptions(spec.roots)).map(({ name }) => name),
  )[0] === SCHEMA_COMMAND;

/**
 * The answer of `schema`, of `schema <command>` and of `schema <name>`.
 *
 * `schema` alone names the tool as the start answer does, every command with its input, the
 * schemas, the options adx gives each kind of command, the roots with what each holds, its default
 * location, its variable and option, the remotes by name and their variables, never their values,
 * the programs with the words, the paths and the limits of each, the stored kinds with the version
 * each is written in, what each action asks the caller, adx's own codes followed by every other
 * code made in the process, and the limits a call meets. `schema <command>` shows the input as
 * JSON Schema with what --help shows, and of a list its listing: its key, the fields of its outline
 * and its page size, then the schema of its whole answer, with the result whole or as --fields may
 * cut it, not the answers of an option alone or of --help; `schema <name>` shows the schema of that
 * name.
 *
 * @param spec - what the call reads of the tool
 * @param tokens - every token of the call
 * @returns the answer of `schema`, or the refusal of an option or of a name it does not know
 */
export function schemaAnswer(spec: ResolvedSpec, tokens: readonly Token[]): Answered {
  const roots = movable(rootOptions(spec.roots)).map(({ name }) => name);
  const [option, ...more] = optionIssues(tokens, spec.name, roots);
  if (option !== undefined) return refused([option, ...more]);
  const name = commandWords(tokens, roots).slice(1).join(' ');
  if (name === '') return answer(overviewOf(spec));
  const target = schemaTargetOf(spec, name);
  if (target === undefined) return refused([unknownName(spec.name, name)]);
  if (target.schema !== undefined) return answer({ schema: jsonSchemaOf(target.schema, 'input') });
  return answer(commandSchemaOf(target.runner));
}

/**
 * Where a schema and a group share a word, the word names the schema, since a group has no schema
 * of its own and each of its commands has more words.
 *
 * @param spec - what the call reads of the tool
 * @param name - a schema, or a command by its words, such as `profile set`
 * @returns the schema or the command, or undefined for a name `schema` does not know
 */
export function schemaTargetOf(spec: ResolvedSpec, name: string) {
  const schema = Object.hasOwn(spec.schemas, name) ? spec.schemas[name] : undefined;
  if (schema !== undefined) return { schema };
  const runner = [...runnersIn(spec.commands)].find(listed => listed.name === name);
  return runner === undefined ? undefined : { runner };
}

/**
 * The start answer and `schema` alone both begin with these, from this one function, so the two
 * never differ.
 *
 * @param spec - what the call reads of the tool
 * @returns the name, the version, what the tool does, and the name of the skill or null
 */
export const infoOf = (spec: ResolvedSpec) => ({
  name: spec.name,
  version: spec.version,
  description: spec.description,
  skill: spec.skill ?? null,
});

/** @returns whether `schema` of the tool shows the name, for a step to it */
export const knows = (spec: ResolvedSpec) => (name: string) =>
  schemaTargetOf(spec, name) !== undefined;

function overviewOf(spec: ResolvedSpec) {
  const commands = [...runnersIn(spec.commands)].map(runner => ({
    command: `${spec.name} ${runner.name}`,
    description: runner.description,
    input: jsonSchemaOf(runner.input, 'input'),
  }));
  const actions = Object.fromEntries(
    ACTIONS.map(([action, description]) => [
      action,
      { exitCode: exitCodeOf({ action }), description },
    ]),
  );
  const roots = spec.roots.map(root => {
    const [{ variable } = {}] = rootOptions([root]);
    return {
      root: root.name,
      description: descriptionOf(root),
      location: shownLocation(root, spec.name),
      ...(variable === undefined ? {} : { variable, option: `--${root.name}` }),
    };
  });
  const remotes = spec.remotes.flatMap(remote => {
    const name = nameOf(remote);
    return name === undefined ? [] : [{ remote: name }];
  });
  const variables = spec.remotes.flatMap(variablesOf);
  const programs = spec.programs.flatMap(program => {
    const declared = declaredOf(program);
    return declared === undefined ? [] : [shownOf(declared)];
  });
  const stored = spec.stored.map(({ name, version }) => ({ name, version }));
  const codes = codesOf();
  const schemas = Object.keys(spec.schemas).map(name => ({ name }));
  return {
    ...infoOf(spec),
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

/**
 * --help as JSON answers what `schema <command>` answers, from the same function, so the two never
 * differ; at a terminal it prints the help text instead.
 *
 * @param runner - the command the call names
 * @returns the answer of --help
 */
export function helpAnswer(runner: Runner): Answered {
  return { answer: successAnswer(commandSchemaOf(runner)), text: () => runner.helpText() };
}

function commandSchemaOf(runner: Runner) {
  const { command, description, ...facts } = runner.schemaFacts();
  return {
    command,
    description,
    input: jsonSchemaOf(runner.input, 'input'),
    ...facts,
    answer: jsonSchemaOf(runner.answer(LineStep), 'output'),
  };
}

const answer = (result: unknown): Answered => ({ answer: successAnswer(result) });

// `schema` answers the same in every directory, so the option of a root changes nothing here.
function optionIssues(tokens: readonly Token[], tool: string, roots: readonly string[]) {
  const values = rootValues(tokens, roots);
  return tokens.flatMap((token, index) => {
    if (token.kind === 'positional') return [];
    const value = values.has(index + 1) ? tokens[index + 1] : undefined;
    const issue = roots.includes(pathOf(token))
      ? unchangedBy(token, value, `${tool} ${SCHEMA_COMMAND}`)
      : unknownOption.at(pathOf(token), `schema takes no option ${rawOf(token)}`);
    return [issue.next(everySchemaOf(tool))];
  });
}

const unknownName = (tool: string, name: string) =>
  unknownCommand
    .issue(`${tool} ${SCHEMA_COMMAND} knows no ${name}: it shows a command or a schema`)
    .next(everySchemaOf(tool));

// Each refusal of `schema` names `schema` alone, the call that shows every command.
const everySchemaOf = (tool: string) =>
  callStep('shows every command and its input', [tool, SCHEMA_COMMAND]);

const rawOf = (token: Token) => (token.kind === 'option' ? token.rawName : '--');

const pathOf = (token: Token) => (token.kind === 'option' ? token.name : '--');
