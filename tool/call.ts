/**
 * One call of a tool: the arguments routed to `schema`, a command, the start answer, a group or
 * --version, and the answer in JSON or as text: the form --output forces, else text at a
 * terminal and JSON when piped.
 *
 * call: the exit code and what the call writes, for main() and for the test kit's run().
 * lostAnswer: what the program writes for an error that no call awaited, for main().
 *
 * The one $try around a whole call of the program stands here, since main() and run() share it;
 * invoke and called each have their own. Below it, nothing catches a bug, so a programming error
 * reaches it and is answered as INTERNAL_ERROR.
 *
 * @example const ran = await call(spec, { tokens: tokensOf(['greet']), tty: false, stdin });
 */
import { $try } from '@honeyglass/utils/ts';
import { formOf, lineStep, listed, refused, route } from '#command';
import type { Answered, Runner } from '#command';
import {
  answerOfError,
  answerOfRefused,
  callStep,
  exitCodeOf,
  internalError,
  listing,
  movable,
  optionWords,
  refusedWith,
  step,
  stepsOf,
  UNKNOWN_STATE,
  withSteps,
  wordsOfStep,
  writtenAnswer,
} from '#core';
import type { Around, Issue, Ran, Step, Surroundings, Token } from '#core';
import { Located, rootOptions, within } from '#files';
import type { Moved } from '#files';
import { Runs } from '#program';
import { Line } from '#remote';
import { helpAnswer, namesSchema, schemaAnswer } from './schema.ts';
import { setupIssues } from './call.setup.ts';
import { started } from './call.start.ts';
import { textOf } from './text.ts';
import { through } from './through.ts';
import type { ResolvedSpec } from './tool.ts';
import { besideVersion, namesVersion, versionAnswer } from './call.version.ts';

/**
 * @param spec - what the call reads of the tool
 * @param around - the tokens of the arguments, and whether stdout is a terminal
 * @returns the exit code, the answer for stdout, and for a bug the error for stderr; it never rejects
 */
export async function call(spec: ResolvedSpec, around: Around): Promise<Ran> {
  const read = formOf(around.tokens, spec.name);
  const tty = ttyOf(read, around);
  const answering = async () => written(await answered(spec, around, read), tty, spec.name);
  const { data, error } = await $try(answering);
  if (error === null) return data;
  return written(answerOfError(error), tty, spec.name);
}

/**
 * Such an error, a timer that throws or a promise nobody awaits, is a bug whatever it holds, so
 * it never keeps the kind of a RefusalError.
 *
 * @param spec - what the call reads of the tool
 * @param around - the tokens of the arguments, and whether stdout is a terminal
 * @param error - what the process caught
 * @returns INTERNAL_ERROR with action bug, in the form the call answers in, and the error for stderr
 */
export function lostAnswer(spec: ResolvedSpec, around: Around, error: unknown): Ran {
  const issue = internalError.issue('the tool broke on an error that no call awaited');
  const answered = answerOfRefused(refusedWith([issue], UNKNOWN_STATE, error));
  return written(answered, ttyOf(formOf(around.tokens, spec.name), around), spec.name);
}

// The form --output forces, else text at a terminal.
const ttyOf = (read: ReturnType<typeof formOf>, around: Around) =>
  'form' in read && read.form !== undefined ? read.form === 'text' : around.tty;

// The setup first, so a mistake in it shows on every call, then --output, then the words, then
// the command.
async function answered(
  spec: ResolvedSpec,
  around: Around,
  read: ReturnType<typeof formOf>,
): Promise<Answered> {
  const [wrong, ...more] = setupIssues(spec, around.network, around.disk);
  if (wrong !== undefined) return refused([wrong, ...more]);
  if ('answered' in read) return read.answered;
  if ('issues' in read) return refused(read.issues);
  const { tokens } = read;
  if (namesVersion(tokens)) return versionAnswer(spec);
  const roots = movable(rootOptions(spec.roots)).map(({ name }) => name);
  const [beside, ...besides] = besideVersion(spec.name, tokens, roots);
  if (beside !== undefined) return refused([beside, ...besides]);
  if (namesSchema(spec, tokens)) return schemaAnswer(spec, tokens);
  const routed = route(spec.commands, tokens, spec.name, roots);
  if (routed.found === 'command') return commandAnswered(spec, routed, around);
  if (routed.found === 'group' && routed.words.length === 0) {
    return startedIn(spec, around, routed.directories);
  }
  if (routed.found === 'group') return listed(routed.table, [spec.name, ...routed.words]);
  const [first, ...rest] = inDirectories(spec, around, routed.issues, routed.directories);
  return refused([first, ...rest]);
}

// The answer of the tool alone depends on the directory, so a step to it keeps each directory the call
// moved, by option or by variable, as every step does, since a variable does not survive from
// one shell call to the next. A directory is checked first, as the tool alone and every command
// check it: one that is not there stands in the answer as ROOT_NOT_FOUND, and when a directory
// failed, or a root option named none, the step names no command, so no call lands in another
// directory. A group answers the same in every directory and refuses the option, so a step to it names
// none and its directories are not read.
function inDirectories(
  spec: ResolvedSpec,
  around: Surroundings,
  issues: readonly Issue[],
  directories: Readonly<Record<string, string>> | undefined,
) {
  const alone = (issue: Issue) => stepsOf(issue).some(named => namesAlone(named, spec.name));
  if (issues.some(alone) === false) return issues;
  // No handler runs here, so no file stands at a field.
  const roots = directories === undefined ? undefined : new Located(spec, around, directories, []);
  const failed = roots?.issues() ?? [];
  const moved = roots !== undefined && failed.length === 0 ? roots.moved() : undefined;
  return [...issues.map(issue => inMoved(issue, spec.name, moved)), ...failed];
}

const namesAlone = (named: Step, tool: string) => {
  const words = wordsOfStep(named);
  return words?.length === 1 && words[0] === tool;
};

const inMoved = (issue: Issue, tool: string, moved: readonly Moved[] | undefined) =>
  withSteps(
    issue,
    stepsOf(issue).map(named => movedStep(named, tool, moved)),
  );

function movedStep(named: Step, tool: string, moved: readonly Moved[] | undefined) {
  if (namesAlone(named, tool) === false) return named;
  if (moved === undefined) return step(named.description);
  if (moved.length === 0) return named;
  const words = moved.flatMap(({ option, directory }) => optionWords(option, directory));
  return callStep(named.description, [tool, ...words]);
}

// Help, --fields alone and a mistake in the arguments end the call before its handler.
async function commandAnswered(
  spec: ResolvedSpec,
  routed: { runner: Runner; rest: readonly Token[]; before: readonly Issue[] },
  around: Around,
) {
  const read = await routed.runner.read(routed.rest, routed.before, around.stdin);
  if ('help' in read) return helpAnswer(routed.runner);
  return 'answer' in read ? read : through(spec, { runner: routed.runner, ...read }, around);
}

// The first steps carry a directory the variable or the option moved, as every step does. `start`
// may read a server, as any handler may.
async function startedIn(
  spec: ResolvedSpec,
  around: Surroundings,
  directories: Readonly<Record<string, string>>,
) {
  const roots = new Located(spec, around, directories, []);
  const [missing, ...more] = roots.issues();
  if (missing !== undefined) return refused([missing, ...more]);
  const line = new Line(spec, around, []);
  const runs = new Runs(spec, around, []);
  const work = () => line.run(() => runs.run(() => started(spec, roots.moved())));
  return within(roots, () => listing(around.scope, spec, work));
}

// Each step written as a line of the tool, then text at a terminal, else one JSON document, so a
// program that reads the answer parses it.
function written(answered: Answered, tty: boolean, tool: string): Ran {
  const { answer, err } = writtenAnswer(answered, step => lineStep(step, tool));
  const stdout = tty ? textOf(answer, answered.text) : `${JSON.stringify(answer)}\n`;
  return { exitCode: exitCodeOf(answer), stdout, stderr: err };
}
