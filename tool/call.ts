/**
 * One call of a tool: the arguments routed to `schema`, a command, the start answer, a group or
 * --version, and the answer in JSON or as text: the form --output forces, else text at a
 * terminal and JSON when piped.
 *
 * call: the exit code and what the call writes, for main() and for the test kit's run().
 * lostAnswer: what the program writes for an error that no call awaited, for main().
 *
 * The one $try of adx around a whole call stands here, since main() and run() share it. Below it,
 * nothing catches a bug, so a programming error reaches it and is answered as INTERNAL_ERROR.
 *
 * @example const ran = await call(shell, { tokens: tokensOf(['greet']), tty: false, stdin });
 */
import { $try } from '@honeyglass/utils/ts';
import { formOf, listed, refused, route } from '../command/index.ts';
import type { Answered, Runner } from '../command/index.ts';
import {
  answerOfError,
  answerOfRefused,
  exitCodeOf,
  internalError,
  listing,
  movable,
  refusedWith,
  stepOf,
  UNKNOWN_STATE,
} from '../core/index.ts';
import type { Around, Issue, Ran, Surroundings, Token } from '../core/index.ts';
import { Located, rootOptions, within } from '../files/index.ts';
import type { Moved } from '../files/index.ts';
import { Runs } from '../program/index.ts';
import { Line } from '../remote/index.ts';
import { lineOf, optionWords } from '../steps/index.ts';
import { namesSchema, schemaAnswer } from './schema.ts';
import { setupIssues } from './setup.ts';
import { started } from './start.ts';
import { textOf } from './text.ts';
import { through } from './through.ts';
import type { Shell } from './tool.ts';
import { besideVersion, namesVersion, versionAnswer } from './version.ts';

/**
 * @param shell - what the call reads of the tool
 * @param around - the tokens of the arguments, and whether stdout is a terminal
 * @returns the exit code, the answer for stdout, and for a bug the error for stderr; it never rejects
 */
export async function call(shell: Shell, around: Around): Promise<Ran> {
  const read = formOf(around.tokens, shell.name);
  const tty = ttyOf(read, around);
  const answering = async () => written(await answered(shell, around, read), tty);
  const { data, error } = await $try(answering);
  if (error === null) return data;
  const { answer, err } = answerOfError(error);
  return { ...written({ answer }, tty), stderr: err };
}

/**
 * Such an error, a timer that throws or a promise nobody awaits, is a bug whatever it holds, so
 * it never keeps the kind of a RefusalError.
 *
 * @param shell - what the call reads of the tool
 * @param around - the tokens of the arguments, and whether stdout is a terminal
 * @param error - what the process caught
 * @returns INTERNAL_ERROR with action bug, in the form the call answers in, and the error for stderr
 */
export function lostAnswer(shell: Shell, around: Around, error: unknown): Ran {
  const issue = internalError.issue('the tool broke on an error that no call awaited');
  const { answer, err } = answerOfRefused(refusedWith([issue], UNKNOWN_STATE, error));
  return { ...written({ answer }, ttyOf(formOf(around.tokens, shell.name), around)), stderr: err };
}

// The form --output forces, else text at a terminal.
const ttyOf = (read: ReturnType<typeof formOf>, around: Around) =>
  'form' in read && read.form !== undefined ? read.form === 'text' : around.tty;

// The setup first, so a mistake in it shows on every call, then --output, then the words, then
// the command.
async function answered(
  shell: Shell,
  around: Around,
  read: ReturnType<typeof formOf>,
): Promise<Answered> {
  const [wrong, ...more] = setupIssues(shell, around.network);
  if (wrong !== undefined) return refused([wrong, ...more]);
  if ('answered' in read) return read.answered;
  if ('issues' in read) return refused(read.issues);
  const { tokens } = read;
  if (namesVersion(tokens)) return versionAnswer(shell);
  const roots = movable(rootOptions(shell.roots)).map(({ name }) => name);
  const [beside, ...besides] = besideVersion(shell.name, tokens, roots);
  if (beside !== undefined) return refused([beside, ...besides]);
  if (namesSchema(shell, tokens)) return schemaAnswer(shell, tokens);
  const routed = route(shell.commands, tokens, shell.name, roots);
  if (routed.found === 'command') return commandAnswered(shell, routed, around);
  if (routed.found === 'group' && routed.words.length === 0) {
    return startedIn(shell, around, routed.directories);
  }
  if (routed.found === 'group') return listed(routed.table, [shell.name, ...routed.words]);
  const [first, ...rest] = inDirectories(shell, around, routed.issues, routed.directories);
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
  shell: Shell,
  around: Surroundings,
  issues: readonly Issue[],
  directories: Readonly<Record<string, string>> | undefined,
) {
  if (issues.some(issue => namesAlone(issue, shell.name)) === false) return issues;
  // No handler runs here, so no file stands at a field.
  const roots = directories === undefined ? undefined : new Located(shell, around, directories, []);
  const failed = roots?.issues() ?? [];
  const moved = roots !== undefined && failed.length === 0 ? roots.moved() : undefined;
  return [...issues.map(issue => inMoved(issue, shell.name, moved)), ...failed];
}

const namesAlone = (issue: Issue, tool: string) => stepOf(issue)?.command === tool;

function inMoved(issue: Issue, tool: string, moved: readonly Moved[] | undefined) {
  const step = stepOf(issue);
  if (step === undefined || namesAlone(issue, tool) === false) return issue;
  if (moved === undefined) return issue.command({ description: step.description });
  if (moved.length === 0) return issue;
  const words = moved.flatMap(({ option, directory }) => optionWords(option, directory));
  return issue.command({ description: step.description, command: lineOf([tool, ...words]) });
}

// Help, --fields alone and a mistake in the arguments end the call before its handler.
async function commandAnswered(
  shell: Shell,
  routed: { runner: Runner; rest: readonly Token[]; before: readonly Issue[] },
  around: Around,
) {
  const read = await routed.runner.read(routed.rest, routed.before, around.stdin);
  return 'answer' in read ? read : through(shell, { runner: routed.runner, ...read }, around);
}

// The first steps carry a directory the variable or the option moved, as every step does. `start`
// may read a server, as any handler may.
async function startedIn(
  shell: Shell,
  around: Surroundings,
  directories: Readonly<Record<string, string>>,
) {
  const roots = new Located(shell, around, directories, []);
  const [missing, ...more] = roots.issues();
  if (missing !== undefined) return refused([missing, ...more]);
  const line = new Line(shell, around, []);
  const runs = new Runs(shell, around, []);
  const work = () => line.run(() => runs.run(() => started(shell, roots.moved())));
  return within(roots, () => listing(around.scope, shell, work));
}

// Text at a terminal, else one JSON document, so a program that reads the answer parses it.
function written({ answer, text, err }: Answered, tty: boolean): Ran {
  const stdout = tty ? textOf(answer, text) : `${JSON.stringify(answer)}\n`;
  return { exitCode: exitCodeOf(answer), stdout, stderr: err ?? '' };
}
