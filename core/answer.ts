/**
 * The answer every call writes, and the exit code it ends with.
 *
 * Answer: that answer, of a success or of a refusal, in the shape answerSchema holds: all seven
 * keys, in the order of the schema.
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
import { issueAnswer } from './issue.ts';
import { actionOf } from './answer.action.ts';
import type { answerSchema } from './answer.schema.ts';
import type { Checked } from './command.schema.ts';
import { NOTHING_CHANGED, UNKNOWN_STATE } from './limits.ts';
import type { Refused } from './refused.ts';

export interface Answer<O> extends Omit<Checked<ReturnType<typeof answerSchema>>, 'result'> {
  result: O | null;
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
  issues: readonly Answer<unknown>['issues'][number][] = refused.issues.map(issue =>
    issueAnswer(issue),
  ),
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
