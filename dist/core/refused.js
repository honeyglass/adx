import { readRefusal, RefusalError } from '@honeyglass/utils/ts';
import { actionOfIssue } from "./issue.js";
import { NOTHING_CHANGED } from "./limits.js";
export class Refused extends RefusalError {
    issues;
    static [Symbol.hasInstance](value) {
        return Function.prototype[Symbol.hasInstance].call(this, value);
    }
    constructor(r, issues = []) {
        super(r);
        this.issues = issues;
    }
}
export function refusedWith(issues, state, cause) {
    return refusedAs(actionOfIssue(issues[0]), issues, state, cause);
}
export function placedAnew(refused, issues, cause) {
    const [was] = refused.issues;
    const kept = was !== undefined && actionOfIssue(was) === actionOfIssue(issues[0]);
    const kind = kept ? refused.kind : actionOfIssue(issues[0]);
    const state = readRefusal(refused.message)?.state ?? NOTHING_CHANGED;
    return refusedAs(kind, issues, state, cause);
}
function refusedAs(kind, issues, state, cause) {
    const codes = issues.map(issue => issue.code).join(', ');
    const refusal = {
        kind,
        step: 'adx',
        reason: `the call was refused with ${codes}`,
        next: 'read the issues of the answer',
        state,
        cause,
    };
    return new Refused(refusal, issues);
}
export const refuse = (...issues) => refusedWith(issues, NOTHING_CHANGED);
const verifies = new WeakMap();
export const withVerify = (error, step) => void verifies.set(error, step);
export const verifyOf = (error) => typeof error === 'object' && error !== null ? verifies.get(error) : undefined;
const files = new WeakMap();
export const aboutText = (refused, ofFile) => {
    files.set(refused, ofFile);
    return refused;
};
export const aboutFile = (error, file) => (typeof error === 'object' && error !== null ? files.get(error)?.(file) : undefined) ?? error;
