/**
 * What every feature of adx shares: the answer, its actions and exit codes, issues and refusals.
 *
 * Answer, Action, PossibleValue, writtenAnswer, ...: the answer, its parts, and what writes it.
 * Issue, Code, code, notInList, ...: an issue, its parts, and the codes that raise one.
 * Refused, failed, NOTHING_CHANGED, ...: the refusal of adx, what it left, and any error as one.
 * layersOf, isObject, takesOtherKeys, checkedBy, ...: what adx reads of a Zod schema, and checks.
 * AnyList, Schema, Listing, Source, ...: what a command takes and lists, and its sources.
 * Step, step, commandStep, ResolvedStep, ...: a next move, its makers, and it resolved.
 * Remote, Network, Program, KIT_TOKEN, ...: remotes, programs, their ports, and the test kit.
 * entered, listing, refusing, Surroundings, Ran, ...: the call that runs, what it gets and leaves.
 * File, Root, Writer, Written, shownAs, ...: roots and files, and the writes of one call.
 * wordsOf, lineOf, isDecimal, nameIssue, ...: the words, numbers and names of a command line.
 * codePointsIn, STDIN_LIMIT, Maybe, isRecord: the length of a text, and shapes every feature meets.
 *
 * The file each name comes from says in its header what the name is.
 *
 * @example import { code, Refused } from '#core';
 */
export type { Answer, AnswerIssue } from './answer.schema.ts';
export { answerSchema, PossibleValue } from './answer.schema.ts';
export {
  entered,
  hasHeld,
  holdIfRefusing,
  isHeld,
  refusing,
  throwIfHeld,
  valueOf,
} from './call.ts';
export { listing, unlisted } from './call.listed.ts';
export { exitCodeOf, issueAnswer, refusalAnswer, successAnswer } from './answer.ts';
export type { Code } from './code.ts';
export { code, codesMade, factsOf, isCode } from './code.ts';
export {
  accessRefused,
  declaration,
  fileNotFound,
  inputTooLarge,
  internalError,
  invalidInput,
  missingValue,
  networkFailed,
  notInList,
  notInListAt,
  serverBusy,
  serverRefused,
  storedInvalid,
  systemRefused,
  urlNotAllowed,
} from './issues.ts';
export { isDecimal } from './words.decimal.ts';
export { codePointsIn } from './length.ts';
export type { Listing, Page } from './command.listing.ts';
export {
  answerOfError,
  answerOfRefused,
  failed,
  refusedOf,
  saidAnew,
  writtenAnswer,
} from './refused.failed.ts';
export type { Path, SchemaPlace } from './issue.ts';
export {
  inDirectory,
  isPath,
  Issue,
  actionOfIssue,
  raisedBy,
  raisedFrom,
  rootOf,
  schemaPlaceOf,
  stepsOf,
  withNext,
  withSteps,
  withHint,
  withValues,
  withSchemaPlace,
  asBug,
} from './issue.ts';
export type { Action } from './answer.action.ts';
export {
  BARE,
  KIT_ORIGIN,
  KIT_TOKEN,
  MOCK_ORIGINS_VARIABLE,
  MOCKS_ONLY_VARIABLE,
  NOTHING_CHANGED,
  PROGRAM_ROUTE,
  SCHEMA_COMMAND,
  STDIN_LIMIT,
  UNKNOWN_STATE,
  UNSEEN_STATE,
  VALUES_LIMIT,
} from './limits.ts';
export { nameIssue } from './names.ts';
export { wordsOf } from './words.ts';
export { quoted } from './words.quote.ts';
export { lineOf, optionWords } from './words.line.ts';
export { saidPart, secondsPart } from './refused.said.ts';
export {
  aboutFile,
  aboutText,
  placedAnew,
  Refused,
  refuse,
  refusedWith,
  verifyOf,
  withVerify,
} from './refused.ts';
export type { Failure } from './schema.schema.ts';
export {
  baseOf,
  brokenLinesIn,
  checkedBy,
  failuresOf,
  ID,
  isId,
  isObject,
  keysOf,
  layersOf,
  MULTILINE,
  nearestIssues,
  schemasAlong,
  schemasIn,
  takesOtherKeys,
  unknownKeysIn,
  unknownKindsIn,
} from './schema.schema.ts';
export { builtFor, realRun } from './command.ts';
export type { AdxFields, AnyList, Samples, TakenBy, Used, UseGiven } from './command.ts';
export type { Checked, Empty, Given, In, Obj, Schema, Unchecked } from './command.schema.ts';
export type {
  Declared,
  Existing,
  Known,
  Listed,
  ListRef,
  Requirement,
  Source,
  Sourced,
  Sources,
} from './command.source.ts';
export { existingBrand, refBrand, requirementBrand } from './command.source.ts';
export type {
  Act,
  Address,
  Auth,
  Incoming,
  Mock,
  Network,
  NotPublic,
  On,
  Outgoing,
  ProgramMock,
  Remote,
  RemoteMock,
  Request,
  Unreached,
} from './remote.ts';
export { kitMark, noMockLead, publicAddressOf, timeoutError, withoutUser } from './remote.ts';
export { kitOrigins, noProgramLead } from './remote.kit.ts';
export { linkedDir, linkOf, runDirAt, runPlaceOf } from './program.ts';
export type {
  Arg,
  Beside,
  Inside,
  InsideKeys,
  Laid,
  Link,
  LinkedDir,
  Play,
  Program,
  Programs,
  RunDir,
  RunBroken,
  RunCall,
  RunEnded,
  RunPart,
  RunResult,
} from './program.ts';
export { issueOf, pathErrorOf } from './refused.unmapped.ts';
export type { PathError } from './refused.unmapped.ts';
export type {
  CommandStep,
  OptionType,
  ResolvedStep,
  Step,
  StepParts,
  Target,
  TargetField,
} from './step.ts';
export {
  callStep,
  callText,
  commandStep,
  fieldsStep,
  isStep,
  knownSchemaStep,
  partsOfStep,
  personStep,
  schemaNameOf,
  schemaStep,
  staticStepAnswer,
  step,
  unmadeStepIssue,
  wordsOfStep,
} from './step.ts';
export { isRecord } from './types.ts';
export type {
  Around,
  Disk,
  Entry,
  Maybe,
  Piped,
  Ran,
  Scope,
  Stdin,
  Surroundings,
  Token,
} from './types.ts';
export type {
  Changes,
  Dir,
  File,
  FileWriter,
  RemoteFile,
  Root,
  RootOption,
  RootSource,
  Stored,
  Writer,
} from './files.ts';
export { Written } from './files.schema.ts';
export { movable, shownAs, shownPathOf } from './files.ts';
