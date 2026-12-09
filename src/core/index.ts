/**
 * What every feature of adx shares: the answer, its actions and exit codes, issues and refusals.
 *
 * Answer, exitCodeOf, refusalAnswer: the answer and the exit code it ends with.
 * Action: who acts after a refusal.
 * Path, Issue, withCommand, withHint, asBug, atField, stepOf: an issue, its place, command, hint, field
 * and step.
 * atRoot, rootOf, inDirectory, actionOfIssue: an issue at a root, its root, its message with the
 * directory of the root, and the action of an issue.
 * SchemaPlace, placed, placeOf: where an INVALID_INPUT issue stands in the schema that failed.
 * raisedFrom, raisedBy: a copy of an issue a source refused with, marked with its field.
 * layersOf, baseOf, schemasAlong, failuresOf, unknownKeysIn, keysOf: a Zod schema's layers and
 * parts, the failures of a parse, the keys an object would drop, and those it names; the kinds
 * of schema these walks cannot look into; schemasIn, every schema a schema holds.
 * MULTILINE, brokenLinesIn: the mark of multiline(), and each plain string that is no one line.
 * ID, isId: the check of id(), and whether a field is one.
 * codePointsIn: the length of a text in characters.
 * Page, Listing: one page a list asks for, and what its handler answers.
 * Step, CommandStep, commandStep, Target, StepOption, partsOfStep: a next move, and one to a
 * command.
 * Command, ListCommand, AnyList, builtFor, realRun, Obj, Empty, In, Given, Use, UseGiven,
 * InvokeOptions: a command as a value, as every feature names it, and what it takes.
 * Code, code, factsOf: a code a tool declares and raises, and its name, action and hint.
 * unknownCommand, unknownOption, invalidInput, declaration, ...: codes adx raises itself, and
 * ADX_CODES, all of them.
 * Refused, refusedWith, NOTHING_CHANGED, UNKNOWN_STATE: the refusal of adx, and what it left.
 * placedAnew: a refusal with its issues placed anew, its kind kept.
 * withVerify, verifyOf: the verify of `apply`, kept beside a refusal out of it.
 * aboutText, aboutFile: a refusal of a stored text, and the same refusal said of its file.
 * failed, refusedOf, answerOfError, answerOfRefused, saidAnew: any error as a refusal of adx, as an
 * answer.
 * isDecimal, escaped, oneLine: the one form of a number, and text escaped for a terminal.
 * PossibleValue, Source, Sources, ...: where the values of a field come from, and the port to them.
 * status: the HTTP status of a failed send.
 * issueOf: the issue of an error nobody mapped, as the guide's table sorts it.
 * PathError, pathErrorOf: a system error on a path, and the first one along a chain.
 * Remote, Request, Auth, Act, Mock, Network, Address, Outgoing, Incoming, Unreached, NotPublic:
 * remotes, and the port to the network; KIT_TOKEN, the token a request carries under the test kit;
 * publicAddressOf, the URL a public remote reads, checked by its text.
 * MOCKS_ONLY, MOCK_ORIGINS, KIT_ORIGIN, kitOrigins, PROGRAM_ROUTE, noProgramLead: what the test
 * kit and a tool it runs as a program agree on.
 * Program, Arg, RunDir, LinkedDir, Inside, InsideKeys, Beside, runDirAt, runPlaceOf, linkedDir, linkOf, Link: a
 * declared program, the parts of its arguments, and the directories a run links in.
 * Programs, RunCall, RunPart, Laid, Play, RunEnded, RunBroken, RunResult: the port to the programs
 * of the system, one run through it, and how it ended.
 * entered, valueOf, refusing, isRefusing, isHeld, Held: the values of the call that runs, and the
 * block of every remote while a refusal is answered.
 * listing, unlisted: the stored kinds of the call that runs, and the refusal of one it lacks.
 * urlNotAllowed, envMissing, serverRefused, networkFailed: the codes of remotes.
 * Token, Piped, Stdin, Disk, Entry, Surroundings, Around, Ran: what one call gets and leaves.
 * File, RemoteFile, Dir, Root, RootSource, Stored, Changes, Written, FileWriter, Writer: roots and
 * files, a file at a URL, and the writes of one call.
 * shownAs, shownPathOf: a file or directory adx made, and its path as adx shows it.
 * RootOption, movable: a root of the tool by its name, and the roots a call can move.
 * pathOutside, fileNotFound, notAFile, notADirectory, alreadyExists, pathRefused, rootNotFound,
 * storedInvalid, newerVersion: the codes of roots and files.
 * STDIN_LIMIT: how many characters of stdin `--input -` takes.
 * LONG_LIST, LARGE_OUTPUT, largeness: when an answer is a long list or a large document.
 * nameIssue: the issue of a name a tool gives that has not the form of its kind.
 * wordsOf, BARE: the words of one plain call of a command line, read as a shell reads them, and
 * the form of a word that stays bare.
 * shows, quoted: whether a text shows only characters that show, and a text in quotes for the
 * shell that does.
 * saidPart, secondsPart: what the other side of a failed run or request said, quoted, and how long
 * it took, as the end of its message.
 *
 * @example import { code, Refused } from '../core/index.ts';
 */
export type { Answer } from './answer.ts';
export { entered, Held, isHeld, isRefusing, refusing, valueOf } from './call.ts';
export { listing, unlisted } from './listed.ts';
export { exitCodeOf, refusalAnswer } from './answer.ts';
export type { Code } from './code.ts';
export { code, codesMade, factsOf } from './code.ts';
export {
  ADX_CODES,
  alreadyExists,
  declaration,
  envMissing,
  fileNotFound,
  inputTooLarge,
  internalError,
  invalidInput,
  invalidJson,
  missingInput,
  missingValue,
  networkFailed,
  newerVersion,
  notADirectory,
  notAFile,
  notInList,
  notInListAt,
  optionBeforeCommand,
  pathOutside,
  pathRefused,
  repeatedOption,
  rootNotFound,
  serverRefused,
  storedInvalid,
  systemRefused,
  unexpectedArgument,
  unexpectedValue,
  unknownCommand,
  unknownOption,
  urlNotAllowed,
} from './codes.ts';
export { isDecimal } from './decimal.ts';
export { escaped, oneLine } from './escape.ts';
export { codePointsIn } from './length.ts';
export type { Listing, Page } from './listing.ts';
export { answerOfError, answerOfRefused, failed, refusedOf, saidAnew } from './failed.ts';
export type { Path, SchemaPlace } from './issue.ts';
export {
  atField,
  atRoot,
  inDirectory,
  Issue,
  issueAnswer,
  actionOfIssue,
  placed,
  placeOf,
  raisedBy,
  raisedFrom,
  rootOf,
  stepOf,
  withCommand,
  withHint,
  asBug,
} from './issue.ts';
export type { Action } from './action.ts';
export { STDIN_LIMIT } from './limits.ts';
export { LARGE_OUTPUT, largeness, LONG_LIST } from './large.ts';
export { nameIssue } from './names.ts';
export { BARE, wordsOf } from './words.ts';
export { quoted, shows } from './quote.ts';
export { saidPart, secondsPart } from './said.ts';
export {
  aboutFile,
  aboutText,
  NOTHING_CHANGED,
  placedAnew,
  Refused,
  refuse,
  refusedWith,
  UNKNOWN_STATE,
  verifyOf,
  withVerify,
} from './refused.ts';
export type { Failure } from './schema.ts';
export {
  baseOf,
  brokenLinesIn,
  failuresOf,
  ID,
  isId,
  keysOf,
  layersOf,
  MULTILINE,
  schemasAlong,
  schemasIn,
  unknownKeysIn,
  unknownKindsIn,
} from './schema.ts';
export { builtFor, realRun } from './command.ts';
export type {
  AnyList,
  Command,
  Empty,
  Given,
  In,
  InvokeOptions,
  ListCommand,
  Obj,
  Use,
  UseGiven,
} from './command.ts';
export type {
  Declared,
  Existing,
  Known,
  Listed,
  ListRef,
  PossibleValue,
  Requirement,
  Source,
  Sourced,
  Sources,
} from './source.ts';
export { existingBrand, refBrand, requirementBrand } from './source.ts';
export type {
  Act,
  Address,
  Auth,
  Incoming,
  Mock,
  Network,
  NotPublic,
  Outgoing,
  ProgramMock,
  Remote,
  RemoteMock,
  Request,
  Unreached,
} from './remote.ts';
export { KIT_TOKEN, kitMark, noMockLead, publicAddressOf } from './remote.ts';
export {
  KIT_ORIGIN,
  kitOrigins,
  MOCK_ORIGINS,
  MOCKS_ONLY,
  noProgramLead,
  PROGRAM_ROUTE,
} from './kit.ts';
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
export { status } from './status.ts';
export { issueOf, pathErrorOf } from './unmapped.ts';
export type { PathError } from './unmapped.ts';
export type {
  CommandStep,
  OptionType,
  Step,
  StepOption,
  StepParts,
  Target,
  TargetField,
} from './step.ts';
export { commandStep, partsOfStep } from './step.ts';
export type {
  Around,
  Disk,
  Entry,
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
  Written,
} from './files.ts';
export { movable, shownAs, shownPathOf } from './files.ts';
