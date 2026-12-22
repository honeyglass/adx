/**
 * One call of a command answered as its tool answers it, for main(), for invoke and for a call
 * inside the process.
 *
 * through: the answer of the handler with the steps after a success, or the refusal with the
 * steps that help each issue, all within the roots of the call.
 * called: the same for a call inside the process and for invoke, whose input holds the options of
 * adx as fields, with the setup checked and every error answered, so it never rejects, and each
 * step written by the writer of its way.
 *
 * The call runs on a line of the tool's remotes, and among the programs the tool declares. While
 * it answers a refusal, every remote is blocked, so a source a carried field asks sends no
 * request. A real run of an effect with `apply` checks the URL and token of each remote before
 * it writes a file, so one that cannot send refuses with nothing written. After a file was
 * written or a request sent, the state of a refusal adds what the call left, to the state its
 * refusal says: each file written, and each request responded, refused or sent without a
 * response. Only after a send, which may have taken effect, does an issue name the verify of
 * the command. The state of a success says the same of what the call left, else that nothing was
 * changed; a real run whose `apply` ran with no file written and no request sent says that what
 * it changed beside them is not known.
 *
 * @example const answered = await through(spec, { runner, input, run }, around);
 */
import { $try, readRefusal, shown } from '@honeyglass/utils/ts';
import { followsOf, refused, runnerOf, stepsOfAfter } from '#command';
import type { Answered, Run, Runner } from '#command';
import {
  answerOfError,
  answerOfRefused,
  commandStep,
  Issue,
  isRecord,
  issueAnswer,
  listing,
  NOTHING_CHANGED,
  Refused,
  refusedOf,
  refusedWith,
  refusing,
  schemaPlaceOf,
  stepsOf,
  UNKNOWN_STATE,
  verifyOf,
  withNext,
  withSteps,
  writtenAnswer,
} from '#core';
import type { Answer, AnswerIssue, ResolvedStep, Step, Surroundings, Writer } from '#core';
import { Located, staging, within } from '#files';
import { firstPage, listSteps } from '#list';
import { Runs } from '#program';
import { Line } from '#remote';
import { schemaNameAt } from '#schemas';
import { schema, stepAnswer } from '#steps';
import type { Context } from '#steps';
import { sources } from '#values';
import { setupIssues } from './call.setup.ts';
import { detailsOf } from './detail.ts';
import { knows } from './schema.ts';
import type { ResolvedSpec } from './tool.ts';

type Call = { runner: Runner; input: unknown; run: Run };

/**
 * The answer of one call: the steps after a success, or a step for each issue of a refusal.
 *
 * A directory the call moved must be there before anything runs: a missing one is refused,
 * never replaced by another.
 *
 * A success gets the steps a list derives, the following page and the command for one item,
 * then the command's own `next`, then each `after` of the tool for it, in their order; a dry run
 * gets one step instead, the same call for real. An issue gets the steps it names, then those of
 * each `after` of the tool for its code, in their order. An issue with neither gets one step: an
 * INVALID_INPUT issue the schema it lies in, or that of the command; any other, at the cursor of a
 * list, the first page, else, at a field with a source or one item of it, the call that lists the
 * field's values. Each step is resolved with the input of the call, each path as adx shows it,
 * so it carries the call's global fields, the directories it moved and the fields it carries.
 *
 * @param spec - what the call reads of the tool
 * @param call - the command, the input as its caller gave it, and what the run is asked for
 * @param around - the variables, directories and disk of the call
 * @returns the answer of the call
 * @throws any error that is no refusal of adx, as it came
 */
export async function through(
  spec: ResolvedSpec,
  call: Call,
  around: Surroundings,
): Promise<Answered> {
  const fields = call.runner.fieldNames();
  const roots = new Located(spec, around, call.run.directories, fields);
  const [missing, ...more] = roots.issues();
  if (missing !== undefined) return refused([missing, ...more]);
  const line = new Line(spec, around, fields);
  const runs = new Runs(spec, around, fields);
  const work = () => line.run(() => runs.run(() => answeredIn(spec, call, roots, line)));
  return within(roots, () => listing(around.scope, spec, work));
}

/**
 * The answer of one call inside the process, which checks the setup first, as call() does. The
 * writer is required, so no way takes an answer out of here without writing its form, and the one
 * catch of the call covers the writer too.
 *
 * @param spec - what the call reads of the tool
 * @param call - the command, and its input, which holds the options of adx as fields
 * @param around - the surroundings of the person, which the way into the tool hands in
 * @param write - the writer of the way: one resolved step in its form, or undefined to leave it out
 * @returns the answer, each step written by `write`, and for a bug the error for stderr; it never
 * rejects
 */
export async function called<Next>(
  spec: ResolvedSpec,
  call: { runner: Runner; input: unknown },
  around: Surroundings,
  write: (step: ResolvedStep) => Next | undefined,
): Promise<{ answer: Answer<unknown, Next>; err: string }> {
  const { data, error } = await $try(async () =>
    writtenAnswer(await checkedThrough(spec, call, around), write),
  );
  if (error === null) return data;
  return writtenAnswer(answerOfError(error), write);
}

// The setup first, so a mistake in it shows on every call, as call() has it; then the fields of
// adx, as the command line reads its options.
async function checkedThrough(
  spec: ResolvedSpec,
  call: { runner: Runner; input: unknown },
  around: Surroundings,
) {
  const [wrong, ...more] = setupIssues(spec, around.network, around.disk);
  if (wrong !== undefined) return refused([wrong, ...more]);
  const read = call.runner.ready(call.input);
  return 'answer' in read ? read : through(spec, { runner: call.runner, ...read }, around);
}

// The $try here answers a refusal of adx only, which the schema, a list, a handler and
// failed() throw or return, of any kind. Any other error is thrown again as it came, on the line
// after the $try: a bug flies on to the one catch of the call, in main(), in invoke or in called.
async function answeredIn(spec: ResolvedSpec, call: Call, roots: Located, line: Line) {
  const input = call.runner.shown(isRecord(call.input) ? call.input : {});
  const context = {
    tool: spec.name,
    place: `${spec.name} ${call.runner.name}`,
    input,
    global: call.runner
      .fields()
      .filter(field => field.global)
      .map(({ field }) => field),
    directories: roots.moved(),
    knowsSchema: knows(spec),
  };
  const staged = staging({
    replace: call.runner.spec.replace,
    replacing: call.run.replace,
    retry: () =>
      commandStep(
        call.runner,
        {},
        {
          fromCall: input,
          options: { replace: true, dryRun: true },
        },
      ),
  });
  const writer = call.runner.spec.apply === undefined ? staged : readied(staged, line);
  const { data, error } = await $try(() => succeeded(spec, call, context, writer, line));
  if (error === null) return data;
  if (error instanceof Refused === false) throw error;
  const refused = leftBy(refusedOf(error), writer, line);
  const verify = line.sent() ? verifyOf(error) : undefined;
  const placed = roots.placed(refused.issues);
  const own = verify === undefined ? placed : placed.map(i => withNext(i, verify));
  const issues = await refusing(() => helped(spec, call, own, context));
  return answerOfRefused(refused, issues);
}

// The writes of the plan, which check the remotes before the commit writes the first file.
function readied(writer: Writer, line: Line): Writer {
  return {
    paths: input => writer.paths(input),
    files: writer.files,
    get writes() {
      return writer.writes;
    },
    get staged() {
      return writer.staged;
    },
    commit: async () => {
      if (writer.staged > 0) line.ready();
      await writer.commit();
    },
    written: () => writer.written(),
  };
}

const writtenText = (writer: Writer) => {
  const files = writer.written();
  return files.length === 0 ? [] : [`Written: ${files.map(shown).join(', ')}.`];
};

// The one sentence of what a call left: what it says itself, then each file written, then each
// request; empty when the call wrote no file and sent no request.
function leftText(writer: Writer, line: Line, said: readonly string[] = []) {
  const left = [...writtenText(writer), ...line.state()];
  return left.length === 0 ? '' : [...said, ...left].join(' ');
}

// What the call left stands after the state the refusal says; "nothing was changed" goes.
function leftBy(refused: Refused, writer: Writer, line: Line) {
  const own = readRefusal(refused.message)?.state;
  const keep = own === undefined || own === NOTHING_CHANGED ? [] : [own];
  const state = leftText(writer, line, keep);
  return state === '' ? refused : refusedOf(refused, state);
}

// A dry run names the same call for real, with the --replace it was given. The state says what
// the call left; with nothing adx saw left, it is the state the runner answered.
async function succeeded(
  spec: ResolvedSpec,
  call: Call,
  context: Context,
  writer: Writer,
  line: Line,
) {
  const answered = await call.runner.answered(call.input, call.run, writer);
  if (answered.ran === undefined) return answered;
  const replacing = call.run.replace && call.runner.spec.replace === undefined;
  const steps =
    answered.answer.code === 'PLANNED'
      ? [
          commandStep(
            call.runner,
            {},
            {
              fromCall: context.input,
              options: replacing ? { replace: true } : {},
              description: 'the same call for real',
            },
          ),
        ]
      : [
          ...derived(spec, call, context, answered.answer.result),
          ...(call.runner.spec.next?.(answered.ran.result, answered.ran.input) ?? []),
          ...stepsAfter(spec, call.runner, answered.ran),
        ];
  const next = await Promise.all(steps.map(step => stepAnswer(step, context)));
  const left = leftText(writer, line);
  const state = left !== '' ? left : answered.answer.state;
  return { ...answered, answer: { ...answered.answer, state, next } };
}

// The steps of a page read the page as the call answers it, so a key it cut names no detail.
function derived(spec: ResolvedSpec, call: Call, context: Context, page: unknown) {
  if (call.runner.kind !== 'list') return [];
  const [detail] = detailsOf(spec, call.runner);
  return listSteps(page, listCall(call, context), detail);
}

// A page step carries the call as a step carries it, with the fields --fields named.
const listCall = (call: Call, context: Context) => ({
  target: call.runner,
  given: context.input,
  fields: call.run.fields,
  key: call.runner.spec.key,
});

// The steps of every after of the tool that follows the command that ran, or the code of an
// issue, in the order of the tool's `next`. The function of an after for a code takes nothing.
// A function that answers no list is a bug of the tool, answered as a value no maker of a step
// made is.
function stepsAfter(
  spec: ResolvedSpec,
  followed: Runner | string,
  ran: { result: unknown; input: unknown } = { result: undefined, input: undefined },
) {
  return spec.next.flatMap(after => {
    const follows = followsOf(after);
    if (follows === undefined) return [];
    const listed =
      typeof followed === 'string'
        ? follows.codes.includes(followed)
        : follows.commands.some(command => runnerOf(command) === followed);
    if (listed === false) return [];
    const steps = stepsOfAfter(follows, spec.name, ran);
    if (steps instanceof Issue) throw refusedWith([steps], UNKNOWN_STATE);
    return steps;
  });
}

// An issue names its own steps first, then those of each after for its code. Only an issue with
// neither gets the one step adx derives: the schema an INVALID_INPUT issue lies in, else the first
// page for the cursor of a list, else the source of the field the issue stands at. A list has no
// field `cursor`: adx gives it the option. The list of a field's values helps only an issue at the
// field or at one item of it, never at a deeper part such as cv.pages, since the list says what
// the field or each item may be.
//
// One issue and one step after the other: once a source's request was held back, no source in
// `values` counts, so their order alone decides which values a step carries, never which source is
// faster.
async function helped(spec: ResolvedSpec, call: Call, issues: readonly Issue[], context: Context) {
  const answered: AnswerIssue<ResolvedStep>[] = [];
  for (const issue of issues) {
    const steps = [...stepsOf(issue), ...stepsAfter(spec, issue.code)];
    const step = steps.length > 0 ? undefined : derivedStep(spec, call, issue, context);
    const next: ResolvedStep[] = [];
    for (const one of step === undefined ? steps : [step]) {
      next.push(await stepAnswer(one, context));
    }
    answered.push({ ...issueAnswer(withSteps(issue, [])), next });
  }
  return answered;
}

function derivedStep(
  spec: ResolvedSpec,
  call: Call,
  issue: Issue,
  context: Context,
): Step | undefined {
  const { runner } = call;
  const cursor = runner.kind === 'list' && issue.path?.length === 1 && issue.path[0] === 'cursor';
  return (
    schemaStepOf(spec, runner, issue) ??
    (cursor ? firstPage(listCall(call, context)) : undefined) ??
    sources.listStep(runner, issue, context.input)
  );
}

// An INVALID_INPUT issue inside a schema of the tool shows that schema, else the command that ran.
function schemaStepOf(spec: ResolvedSpec, runner: Runner, issue: Issue) {
  const place = schemaPlaceOf(issue);
  if (place === undefined) return undefined;
  const name = schemaNameAt(spec.schemas, place);
  return name === undefined ? runner.schemaStep() : schema.step(name);
}
