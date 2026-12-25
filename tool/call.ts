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

export async function call(spec: ResolvedSpec, around: Around): Promise<Ran> {
  const read = formOf(around.tokens, spec.name);
  const tty = ttyOf(read, around);
  const answering = async () => written(await answered(spec, around, read), tty, spec.name);
  const { data, error } = await $try(answering);
  if (error === null) return data;
  return written(answerOfError(error), tty, spec.name);
}

export function lostAnswer(spec: ResolvedSpec, around: Around, error: unknown): Ran {
  const issue = internalError.issue('the tool broke on an error that no call awaited');
  const answered = answerOfRefused(refusedWith([issue], UNKNOWN_STATE, error));
  return written(answered, ttyOf(formOf(around.tokens, spec.name), around), spec.name);
}

const ttyOf = (read: ReturnType<typeof formOf>, around: Around) =>
  'form' in read && read.form !== undefined ? read.form === 'text' : around.tty;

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

function inDirectories(
  spec: ResolvedSpec,
  around: Surroundings,
  issues: readonly Issue[],
  directories: Readonly<Record<string, string>> | undefined,
) {
  const alone = (issue: Issue) => stepsOf(issue).some(named => namesAlone(named, spec.name));
  if (issues.some(alone) === false) return issues;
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

async function commandAnswered(
  spec: ResolvedSpec,
  routed: { runner: Runner; rest: readonly Token[]; before: readonly Issue[] },
  around: Around,
) {
  const read = await routed.runner.read(routed.rest, routed.before, around.stdin);
  if ('help' in read) return helpAnswer(routed.runner);
  return 'answer' in read ? read : through(spec, { runner: routed.runner, ...read }, around);
}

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

function written(answered: Answered, tty: boolean, tool: string): Ran {
  const { answer, err } = writtenAnswer(answered, step => lineStep(step, tool));
  const stdout = tty ? textOf(answer, answered.text) : `${JSON.stringify(answer)}\n`;
  return { exitCode: exitCodeOf(answer), stdout, stderr: err };
}
