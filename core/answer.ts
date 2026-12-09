/**
 * The answer every call writes, and the exit code it ends with.
 *
 * Answer: that answer, of a success or of a refusal.
 * ExitCode, exitCodeOf: 0 for a success, 1 for a refusal with action fix, ask or retry, 2 for
 * action bug.
 * refusalAnswer: the answer of a refusal, issues only, since next belongs to a success; a
 * refusal without a state, such as failed('', error), states that its changes are not known.
 * The issues may come apart from the refusal, once their commands are written out.
 *
 * @example const exitCode = exitCodeOf(refusalAnswer(refusedOf(error)));
 */
import { readRefusal } from '@honeyglass/utils/ts';
import { issueAnswer } from './issue.ts';
import { actionOf } from './answer.action.ts';
import type { Action } from './answer.action.ts';
import { UNKNOWN_STATE } from './refused.ts';
import type { Refused } from './refused.ts';

export interface Answer<O> {
  ok: boolean;
  applied?: boolean;
  action?: Action;
  state?: string;
  result?: O;
  next?: { description: string; command?: string; requires?: string[] }[];
  issues?: { code: string; path?: string; message: string; hint: string; command?: string }[];
}

export type ExitCode = 0 | 1 | 2;

export function exitCodeOf(answer: Answer<unknown>): ExitCode {
  if (answer.ok) return 0;
  return answer.action === 'bug' ? 2 : 1;
}

/**
 * @param refused - the refusal of a call
 * @param issues - its issues as the answer names them, the refusal's own by default
 * @returns the answer of the refusal
 */
export function refusalAnswer(refused: Refused, issues = refused.issues): Answer<never> {
  return {
    ok: false,
    action: actionOf(refused.kind),
    state: readRefusal(refused.message)?.state ?? UNKNOWN_STATE,
    issues: issues.map(issueAnswer),
  };
}
