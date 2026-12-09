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
 * Schema, Checked: any schema an author gives, and the value it answers once it checked one.
 * Code, code, factsOf: a code a tool declares and raises, and its name, action and hint.
 * invalidInput, declaration, systemRefused, ...: the shared codes, those core/ raises or two or
 * more of the features and the adapter.
 * Refused, refusedWith, NOTHING_CHANGED, UNKNOWN_STATE: the refusal of adx, and what it left.
 * placedAnew: a refusal with its issues placed anew, its kind kept.
 * withVerify, verifyOf: the verify of `apply`, kept beside a refusal out of it.
 * aboutText, aboutFile: a refusal of a stored text, and the same refusal said of its file.
 * failed, refusedOf, answerOfError, answerOfRefused, saidAnew: any error as a refusal of adx, as an
 * answer.
 * isDecimal: the one form of a number.
 * PossibleValue, Source, Sources, ...: where the values of a field come from, and the port to them.
 * firstIn, isHttpResponse: the first answer a function gives for an error of a cause chain, and
 * whether an error of it is a server's response.
 * issueOf: the issue of an error nobody mapped, as the guide's table sorts it.
 * PathError, pathErrorOf: a system error on a path, and the first one along a chain.
 * Remote, Request, Auth, Act, Mock, Network, Address, Outgoing, Incoming, Unreached, NotPublic:
 * remotes, and the port to the network; KIT_TOKEN, the token a request carries under the test kit;
 * publicAddressOf, the URL a public remote reads, checked by its text.
 * Observable, lastValueFrom: the cold request the port answers, RxJS's type, and its last value
 * awaited, so no feature imports RxJS for them.
 * MOCKS_ONLY_VARIABLE, MOCK_ORIGINS_VARIABLE, KIT_ORIGIN, kitOrigins, PROGRAM_ROUTE, noProgramLead:
 * what the test kit and a tool it runs as a program agree on.
 * Program, Arg, RunDir, LinkedDir, Inside, InsideKeys, Beside, runDirAt, runPlaceOf, linkedDir, linkOf, Link: a
 * declared program, the parts of its arguments, and the directories a run links in.
 * Programs, RunCall, RunPart, Laid, Play, RunEnded, RunBroken, RunResult: the port to the programs
 * of the system, one run through it, and how it ended.
 * entered, valueOf, refusing, isRefusing, isHeld, Held: the values of the call that runs, and the
 * block of every remote while a refusal is answered.
 * listing, unlisted: the stored kinds of the call that runs, and the refusal of one it lacks.
 * urlNotAllowed, serverRefused, networkFailed, serverBusy, accessRefused: the codes of remotes.
 * Token, Piped, Stdin, Disk, Entry, Surroundings, Around, Ran: what one call gets and leaves.
 * File, RemoteFile, Dir, Root, RootSource, Stored, Changes, Written, FileWriter, Writer: roots and
 * files, a file at a URL, and the writes of one call.
 * shownAs, shownPathOf: a file or directory adx made, and its path as adx shows it.
 * RootOption, movable: a root of the tool by its name, and the roots a call can move.
 * fileNotFound, storedInvalid: the codes of files.
 * STDIN_LIMIT: how many characters of stdin `--input -` takes.
 * nameIssue: the issue of a name a tool gives that has not the form of its kind.
 * wordsOf, BARE: the words of one plain call of a command line, read as a shell reads them, and
 * the form of a word that stays bare.
 * shows, quoted: whether a text shows only characters that show, and a text in quotes for the
 * shell that does.
 * saidPart, secondsPart: what the other side of a failed run or request said, quoted, and how long
 * it took, as the end of its message.
 *
 * @example import { code, Refused } from '#core';
 */
export type { Answer } from './answer.ts';
export { entered, Held, isHeld, isRefusing, refusing, valueOf } from './call.ts';
export { listing, unlisted } from './call.listed.ts';
export { exitCodeOf, refusalAnswer } from './answer.ts';
export type { Code } from './code.ts';
export { code, codesMade, factsOf } from './code.ts';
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
export { answerOfError, answerOfRefused, failed, refusedOf, saidAnew } from './refused.failed.ts';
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
export type { Action } from './answer.action.ts';
export {
  BARE,
  KIT_ORIGIN,
  KIT_TOKEN,
  MOCK_ORIGINS_VARIABLE,
  MOCKS_ONLY_VARIABLE,
  NOTHING_CHANGED,
  PROGRAM_ROUTE,
  STDIN_LIMIT,
  UNKNOWN_STATE,
} from './limits.ts';
export { nameIssue } from './names.ts';
export { wordsOf } from './words.ts';
export { quoted, shows } from './words.quote.ts';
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
} from './schema.schema.ts';
export { builtFor, realRun } from './command.ts';
export type { AnyList, Command, InvokeOptions, ListCommand, Use, UseGiven } from './command.ts';
export type { Checked, Empty, Given, In, Obj, Schema } from './command.schema.ts';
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
  Outgoing,
  ProgramMock,
  Remote,
  RemoteMock,
  Request,
  Unreached,
} from './remote.ts';
export { kitMark, noMockLead, publicAddressOf } from './remote.ts';
export { lastValueFrom } from './remote.rxjs.ts';
export type { Observable } from './remote.rxjs.ts';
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
export { firstIn, isHttpResponse } from './refused.cause.ts';
export { issueOf, pathErrorOf } from './refused.unmapped.ts';
export type { PathError } from './refused.unmapped.ts';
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
