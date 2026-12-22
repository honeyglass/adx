/**
 * The answer every call writes, and the exit code it ends with.
 *
 * issueAnswer: one issue as every way writes it, its steps for the person only.
 * ExitCode, exitCodeOf: from the action alone, 0 for none, 1 for fix, ask or retry, 2 for bug.
 * successAnswer: the answer of a success, code OK unless a dry run or a real run names its own,
 * action none, and the state Nothing was changed. unless the call names what it left.
 * refusalAnswer: the answer of a refusal, its problems in issues, no result and no next step; a
 * refusal without a state, such as failed('', error), states that its changes are not known.
 * The issues may come apart from the refusal, once their steps are resolved for the call.
 *
 * These two functions are the only writers of ok, code and action, so the three always agree.
 * Both answer resolved steps, and each way writes them in its form with writtenAnswer.
 *
 * @example const exitCode = exitCodeOf(refusalAnswer(refusedOf(error)));
 */
import { readRefusal } from '@honeyglass/utils/ts';
import { partsOf, valuesOf } from './issue.ts';
import type { Issue } from './issue.ts';
import { actionOf } from './answer.action.ts';
import type { Answer, AnswerIssue } from './answer.schema.ts';
import { NOTHING_CHANGED, UNKNOWN_STATE } from './limits.ts';
import type { Refused } from './refused.ts';
import { personStep, staticStepAnswer } from './step.ts';
import type { ResolvedStep } from './step.ts';

// The issue with each of its steps resolved as it stands, since no call resolves it.
function resolvedIssue(issue: Issue): AnswerIssue<ResolvedStep> {
  const { message, hint, steps = [] } = partsOf(issue);
  const values = valuesOf(issue);
  return {
    code: issue.code,
    ...(issue.path === undefined ? {} : { path: issue.path.join('.') }),
    message,
    hint,
    ...(values === undefined ? {} : { values: [...values] }),
    next: steps.map(step => staticStepAnswer(step, `the issue ${issue.code}`)),
  };
}

/**
 * Each step the issue holds is written for the person. Only a call writes a step to a command, or
 * to `schema` by a name it checks.
 *
 * @param issue - an issue of a refusal
 * @returns its code, its path with dots, its message, hint and values, and its steps
 * @throws a bug refusal, DECLARATION, for a step to a command or to `schema` by a name a call
 * checks, which only a call writes, and for a value no maker of a step made; INTERNAL_ERROR for a
 * step only adx makes, such as one to a call of adx's own, which no way writes where no tool
 * answers
 */
export function issueAnswer(issue: Issue): AnswerIssue<{ description: string }> {
  const resolved = resolvedIssue(issue);
  return { ...resolved, next: resolved.next.map(personStep) };
}

export type ExitCode = 0 | 1 | 2;

export function exitCodeOf(answer: Pick<Answer<unknown, unknown>, 'action'>): ExitCode {
  if (answer.action === 'none') return 0;
  return answer.action === 'bug' ? 2 : 1;
}

/**
 * @param result - the result of the call; none is null
 * @param parts - the code of a dry run or a real run, what the call left, and the steps after it
 * @returns the answer of the success
 */
export function successAnswer<Output>(
  result: Output,
  parts: { code?: 'PLANNED' | 'APPLIED'; state?: string; next?: readonly ResolvedStep[] } = {},
): Answer<Output, ResolvedStep> {
  return {
    ok: true,
    code: parts.code ?? 'OK',
    action: 'none',
    state: parts.state ?? NOTHING_CHANGED,
    result: result === undefined ? null : result,
    issues: [],
    next: [...(parts.next ?? [])],
  };
}

/**
 * @param refused - the refusal of a call
 * @param issues - its issues with their steps resolved, the refusal's own by default
 * @returns the answer of the refusal
 * @throws a bug refusal, DECLARATION, for a step of its own issues that only a call resolves, and
 * for a value no maker of a step made
 */
export function refusalAnswer(
  refused: Refused,
  issues: readonly AnswerIssue<ResolvedStep>[] = refused.issues.map(resolvedIssue),
): Answer<never, ResolvedStep> {
  return {
    ok: false,
    code: 'REFUSED',
    action: actionOf(refused.kind),
    state: readRefusal(refused.message)?.state ?? UNKNOWN_STATE,
    result: null,
    issues: [...issues],
    next: [],
  };
}
