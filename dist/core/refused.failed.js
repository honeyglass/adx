import { causeText, readRefusal, RefusalError, trySync$ } from '@honeyglass/utils/ts';
import { refusalAnswer } from "./answer.js";
import { firstIn } from "./refused.cause.js";
import { Issue } from "./issue.js";
import { actionOf } from "./answer.action.js";
import { Refused, refusedWith } from "./refused.js";
import { UNKNOWN_STATE } from "./limits.js";
import { issueOf } from "./refused.unmapped.js";
export function failed(state, cause) {
    return refusedOf(cause, state);
}
export function answerOfError(error) {
    return answerOfRefused(refusedOf(error));
}
export function answerOfRefused(refused, issues) {
    const written = trySync$(() => refusalAnswer(refused, issues));
    if (written.error instanceof Refused)
        return answerOfRefused(written.error);
    if (written.error !== null)
        throw written.error;
    const original = firstIn(refused, link => originals.get(link));
    const kept = original === undefined ? '' : `\nCaused by: ${causeText(original)}`;
    const err = refused.kind === 'bug' ? `${causeText(refused)}${kept}\n` : '';
    return { answer: written.data, err };
}
export function writtenAnswer(answered, write) {
    const err = answered.err ?? '';
    const steps = (resolved) => resolved.flatMap(step => {
        const one = write(step);
        return one === undefined ? [] : [one];
    });
    const written = (answer) => ({
        ...answer,
        issues: answer.issues.map(issue => ({ ...issue, next: steps(issue.next) })),
        next: steps(answer.next),
    });
    const done = trySync$(() => written(answered.answer));
    if (done.error === null)
        return { answer: done.data, err };
    if (done.error instanceof Refused === false)
        throw done.error;
    const refusal = answerOfRefused(refusedOf(done.error, answered.answer.state));
    return { answer: written(refusal.answer), err: `${err}${refusal.err}` };
}
// The whole error stays here, for the answer of a bug only: a handler that takes the refusal finds
// no path of a root in it.
const originals = new WeakMap();
export function saidAnew(said, system, original) {
    const cause = Object.assign(new Error(said), { syscall: system.syscall, code: system.code });
    originals.set(cause, original);
    return cause;
}
export function refusedOf(error, state) {
    if (error instanceof Refused && error.issues.length > 0)
        return restated(error, state);
    if (error instanceof RefusalError)
        return foreign(error, state);
    return refusedWith([issueOf(error)], state ?? UNKNOWN_STATE, error);
}
function restated(refused, state) {
    if (state === undefined && refused.kind !== 'blocked')
        return refused;
    const r = readRefusal(refused.message);
    if (r === undefined)
        return refusedWith([issueOf(refused)], state ?? UNKNOWN_STATE, refused);
    const refusal = { ...r, kind: actionOf(r.kind), state: state ?? r.state, cause: refused };
    return new Refused(refusal, refused.issues);
}
function foreign(error, state) {
    const r = readRefusal(error.message);
    if (r === undefined)
        return refusedWith([issueOf(error)], state ?? UNKNOWN_STATE, error);
    const action = actionOf(r.kind);
    const issue = new Issue('INTERNAL_ERROR', undefined, { action, message: r.reason, hint: r.next });
    const refusal = { ...r, kind: action, state: state ?? r.state ?? UNKNOWN_STATE, cause: error };
    return new Refused(refusal, [issue]);
}
