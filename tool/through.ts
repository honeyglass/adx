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

function leftText(writer: Writer, line: Line, said: readonly string[] = []) {
  const left = [...writtenText(writer), ...line.state()];
  return left.length === 0 ? '' : [...said, ...left].join(' ');
}

function leftBy(refused: Refused, writer: Writer, line: Line) {
  const own = readRefusal(refused.message)?.state;
  const keep = own === undefined || own === NOTHING_CHANGED ? [] : [own];
  const state = leftText(writer, line, keep);
  return state === '' ? refused : refusedOf(refused, state);
}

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

function derived(spec: ResolvedSpec, call: Call, context: Context, page: unknown) {
  if (call.runner.kind !== 'list') return [];
  const [detail] = detailsOf(spec, call.runner);
  return listSteps(page, listCall(call, context), detail);
}

const listCall = (call: Call, context: Context) => ({
  target: call.runner,
  given: context.input,
  fields: call.run.fields,
  key: call.runner.spec.key,
});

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

function schemaStepOf(spec: ResolvedSpec, runner: Runner, issue: Issue) {
  const place = schemaPlaceOf(issue);
  if (place === undefined) return undefined;
  const name = schemaNameAt(spec.schemas, place);
  return name === undefined ? runner.schemaStep() : schema.step(name);
}
