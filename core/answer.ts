/**
 * The answer every call writes, and the exit code it ends with.
 *
 * Answer: that answer, of a success or of a refusal, in the shape answerSchema holds: all seven
 * keys, in the order of the schema; AnswerIssue and NextStep, one issue and one step of it.
 * issueAnswer: one issue as the answer writes it.
 * ExitCode, exitCodeOf: from the action alone, 0 for none, 1 for fix, ask or retry, 2 for bug.
 * successAnswer: the answer of a success, code OK unless a dry run or a real run names its own,
 * action none, and the state Nothing was changed. unless the call names what it left.
 * refusalAnswer: the answer of a refusal, its problems in issues, no result and no next step; a
 * refusal without a state, such as failed('', error), states that its changes are not known.
 * The issues may come apart from the refusal, once their steps are written out.
 *
 * These two functions are the only writers of ok, code and action, so the three always agree.
 *
 * @example const exitCode = exitCodeOf(refusalAnswer(refusedOf(error)));
 */
import { readRefusal } from '@honeyglass/utils/ts';
import { partsOf } from './issue.ts';
import type { Issue } from './issue.ts';
import { actionOf } from './answer.action.ts';
import type { answerSchema } from './answer.schema.ts';
import type { Checked } from './command.schema.ts';
import { NOTHING_CHANGED, UNKNOWN_STATE } from './limits.ts';
import type { Refused } from './refused.ts';
import { staticStepAnswer } from './step.ts';

export interface Answer<Output> extends Omit<Checked<ReturnType<typeof answerSchema>>, 'result'> {
  result: Output | null;
}

/** One issue of a refusal, as the answer writes it. */
export type AnswerIssue = Answer<unknown>['issues'][number];

/** One step of an answer, in its next or in the next of an issue. */
export type NextStep = Answer<unknown>['next'][number];

/**
 * Without the steps, each step the issue holds is written as it stands: a step for the person, or
 * one to a call of adx's own. Only a call writes the line of a step to a command or to `schema`.
 *
 * @param issue - an issue of a refusal
 * @param next - its steps as the answer writes them, written out for the call
 * @returns its code, its path with dots, its message and hint, and its steps
 * @throws a bug refusal, DECLARATION, without the steps, for a step whose line only a call writes,
 * and for a value no maker of a step made
 */
export function issueAnswer(issue: Issue, next?: AnswerIssue['next']): AnswerIssue {
  const { message, hint, steps = [] } = partsOf(issue);
  return {
    code: issue.code,
    ...(issue.path === undefined ? {} : { path: issue.path.join('.') }),
    message,
    hint,
    next: next ?? steps.map(step => staticStepAnswer(step, `the issue ${issue.code}`)),
  };
}

export type ExitCode = 0 | 1 | 2;

export function exitCodeOf(answer: Pick<Answer<unknown>, 'action'>): ExitCode {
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
  parts: { code?: 'PLANNED' | 'APPLIED'; state?: string; next?: Answer<Output>['next'] } = {},
): Answer<Output> {
  return {
    ok: true,
    code: parts.code ?? 'OK',
    action: 'none',
    state: parts.state ?? NOTHING_CHANGED,
    result: result === undefined ? null : result,
    issues: [],
    next: parts.next ?? [],
  };
}

/**
 * @param refused - the refusal of a call
 * @param issues - its issues as the answer writes them, the refusal's own by default
 * @returns the answer of the refusal
 */
export function refusalAnswer(
  refused: Refused,
  issues: readonly AnswerIssue[] = refused.issues.map(issue => issueAnswer(issue)),
): Answer<never> {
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
