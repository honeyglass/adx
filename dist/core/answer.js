import { readRefusal } from '@honeyglass/utils/ts';
import { partsOf, valuesOf } from "./issue.js";
import { actionOf } from "./answer.action.js";
import { NOTHING_CHANGED, UNKNOWN_STATE } from "./limits.js";
import { personStep, staticStepAnswer } from "./step.js";
function resolvedIssue(issue) {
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
export function issueAnswer(issue) {
    const resolved = resolvedIssue(issue);
    return { ...resolved, next: resolved.next.map(personStep) };
}
export function exitCodeOf(answer) {
    if (answer.action === 'none')
        return 0;
    return answer.action === 'bug' ? 2 : 1;
}
export function successAnswer(result, parts = {}) {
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
export function refusalAnswer(refused, issues = refused.issues.map(resolvedIssue)) {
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
