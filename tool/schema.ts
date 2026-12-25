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
import { everySchema } from '#steps';
import { newerVersion } from '#stored';
import type { ResolvedSpec } from './tool.ts';
import { ACTIONS, LIMITS } from './limits.ts';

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

export const namesSchema = (spec: ResolvedSpec, tokens: readonly Token[]) =>
  commandWords(
    tokens,
    movable(rootOptions(spec.roots)).map(({ name }) => name),
  )[0] === SCHEMA_COMMAND;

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

export function schemaTargetOf(spec: ResolvedSpec, name: string) {
  const schema = Object.hasOwn(spec.schemas, name) ? spec.schemas[name] : undefined;
  if (schema !== undefined) return { schema };
  const runner = [...runnersIn(spec.commands)].find(listed => listed.name === name);
  return runner === undefined ? undefined : { runner };
}

export const infoOf = (spec: ResolvedSpec) => ({
  name: spec.name,
  version: spec.version,
  description: spec.description,
  skill: spec.skill ?? null,
});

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

function codesOf() {
  const codes = [...ADX_CODES, ...codesMade()].map(factsOf);
  return codes.filter((facts, i) => codes.findIndex(other => other.code === facts.code) === i);
}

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

function optionIssues(tokens: readonly Token[], tool: string, roots: readonly string[]) {
  const values = rootValues(tokens, roots);
  return tokens.flatMap((token, index) => {
    if (token.kind === 'positional') return [];
    const value = values.has(index + 1) ? tokens[index + 1] : undefined;
    const issue = roots.includes(pathOf(token))
      ? unchangedBy(token, value, `${tool} ${SCHEMA_COMMAND}`)
      : unknownOption.at(pathOf(token), `schema takes no option ${rawOf(token)}`);
    return [issue.next(everySchema)];
  });
}

const unknownName = (tool: string, name: string) =>
  unknownCommand
    .issue(`${tool} ${SCHEMA_COMMAND} knows no ${name}: it shows a command or a schema`)
    .next(everySchema);

const rawOf = (token: Token) => (token.kind === 'option' ? token.rawName : '--');

const pathOf = (token: Token) => (token.kind === 'option' ? token.name : '--');
