import { readRefusal } from '@honeyglass/utils/ts';
import { partsOf, valuesOf } from './issue.ts';
import type { Issue } from './issue.ts';
import { actionOf } from './answer.action.ts';
import type { Answer, AnswerIssue } from './answer.schema.ts';
import { NOTHING_CHANGED, UNKNOWN_STATE } from './limits.ts';
import type { Refused } from './refused.ts';
import { personStep, staticStepAnswer } from './step.ts';
import type { ResolvedStep } from './step.ts';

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

export function issueAnswer(issue: Issue): AnswerIssue<{ description: string }> {
  const resolved = resolvedIssue(issue);
  return { ...resolved, next: resolved.next.map(personStep) };
}

export type ExitCode = 0 | 1 | 2;

export function exitCodeOf(answer: Pick<Answer<unknown, unknown>, 'action'>): ExitCode {
  if (answer.action === 'none') return 0;
  return answer.action === 'bug' ? 2 : 1;
}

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
