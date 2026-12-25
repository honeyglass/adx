import { causeText, readRefusal, RefusalError, trySync$ } from '@honeyglass/utils/ts';
import { refusalAnswer } from './answer.ts';
import type { Answer, AnswerIssue } from './answer.schema.ts';
import { firstIn } from './refused.cause.ts';
import { Issue } from './issue.ts';
import { actionOf } from './answer.action.ts';
import { Refused, refusedWith } from './refused.ts';
import { UNKNOWN_STATE } from './limits.ts';
import { issueOf } from './refused.unmapped.ts';
import type { ResolvedStep } from './step.ts';

export function failed(state: string, cause: unknown): Refused {
  return refusedOf(cause, state);
}

export function answerOfError(error: unknown) {
  return answerOfRefused(refusedOf(error));
}

export function answerOfRefused(refused: Refused, issues?: readonly AnswerIssue<ResolvedStep>[]) {
  const written = trySync$(() => refusalAnswer(refused, issues));
  if (written.error instanceof Refused) return answerOfRefused(written.error);
  if (written.error !== null) throw written.error;
  const original = firstIn(refused, link => originals.get(link));
  const kept = original === undefined ? '' : `\nCaused by: ${causeText(original)}`;
  const err = refused.kind === 'bug' ? `${causeText(refused)}${kept}\n` : '';
  return { answer: written.data, err };
}

export function writtenAnswer<Output, Next>(
  answered: { answer: Answer<Output, ResolvedStep>; err?: string },
  write: (step: ResolvedStep) => Next | undefined,
): { answer: Answer<Output, Next>; err: string } {
  const err = answered.err ?? '';
  const steps = (resolved: readonly ResolvedStep[]) =>
    resolved.flatMap(step => {
      const one = write(step);
      return one === undefined ? [] : [one];
    });
  const written = <Result>(answer: Answer<Result, ResolvedStep>): Answer<Result, Next> => ({
    ...answer,
    issues: answer.issues.map(issue => ({ ...issue, next: steps(issue.next) })),
    next: steps(answer.next),
  });
  const done = trySync$(() => written(answered.answer));
  if (done.error === null) return { answer: done.data, err };
  if (done.error instanceof Refused === false) throw done.error;
  const refusal = answerOfRefused(refusedOf(done.error, answered.answer.state));
  return { answer: written(refusal.answer), err: `${err}${refusal.err}` };
}

// The whole error stays here, for the answer of a bug only: a handler that takes the refusal finds
// no path of a root in it.
const originals = new WeakMap<object, object>();

export function saidAnew(
  said: string,
  system: { syscall: string; code: string },
  original: object,
) {
  const cause = Object.assign(new Error(said), { syscall: system.syscall, code: system.code });
  originals.set(cause, original);
  return cause;
}

export function refusedOf(error: unknown, state?: string): Refused {
  if (error instanceof Refused && error.issues.length > 0) return restated(error, state);
  if (error instanceof RefusalError) return foreign(error, state);
  return refusedWith([issueOf(error)], state ?? UNKNOWN_STATE, error);
}

function restated(refused: Refused, state: string | undefined) {
  if (state === undefined && refused.kind !== 'blocked') return refused;
  const r = readRefusal(refused.message);
  if (r === undefined) return refusedWith([issueOf(refused)], state ?? UNKNOWN_STATE, refused);
  const refusal = { ...r, kind: actionOf(r.kind), state: state ?? r.state, cause: refused };
  return new Refused(refusal, refused.issues);
}

function foreign(error: RefusalError, state: string | undefined) {
  const r = readRefusal(error.message);
  if (r === undefined) return refusedWith([issueOf(error)], state ?? UNKNOWN_STATE, error);
  const action = actionOf(r.kind);
  const issue = new Issue('INTERNAL_ERROR', undefined, { action, message: r.reason, hint: r.next });
  const refusal = { ...r, kind: action, state: state ?? r.state ?? UNKNOWN_STATE, cause: error };
  return new Refused(refusal, [issue]);
}
