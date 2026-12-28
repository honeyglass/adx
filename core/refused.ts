import { readRefusal, RefusalError } from '@honeyglass/utils/ts';
import type { Refusal } from '@honeyglass/utils/ts';
import { actionOfIssue } from './issue.ts';
import type { Issue } from './issue.ts';
import type { Step } from './step.ts';
import { NOTHING_CHANGED } from './limits.ts';

export class Refused<At extends string = string> extends RefusalError {
  readonly issues: readonly Issue<At>[];

  static [Symbol.hasInstance](value: unknown): value is Refused {
    return Function.prototype[Symbol.hasInstance].call(this, value);
  }

  constructor(r: Refusal, issues: readonly Issue<At>[] = []) {
    super(r);
    this.issues = issues;
  }
}

export function refusedWith<At extends string>(
  issues: readonly [Issue<At>, ...Issue<At>[]],
  state: string,
  cause?: unknown,
) {
  return refusedAs(actionOfIssue(issues[0]), issues, state, cause);
}

export function placedAnew<At extends string>(
  refused: Refused,
  issues: readonly [Issue<At>, ...Issue<At>[]],
  cause: unknown,
) {
  const [was] = refused.issues;
  const kept = was !== undefined && actionOfIssue(was) === actionOfIssue(issues[0]);
  const kind = kept ? refused.kind : actionOfIssue(issues[0]);
  const state = readRefusal(refused.message)?.state ?? NOTHING_CHANGED;
  return refusedAs(kind, issues, state, cause);
}

function refusedAs<At extends string>(
  kind: Refusal['kind'],
  issues: readonly [Issue<At>, ...Issue<At>[]],
  state: string,
  cause: unknown,
) {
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

export const refuse = <At extends string>(...issues: [Issue<At>, ...Issue<At>[]]) =>
  refusedWith(issues, NOTHING_CHANGED);

const verifies = new WeakMap<object, Step>();

export const withVerify = (error: object, step: Step) => void verifies.set(error, step);

export const verifyOf = (error: unknown) =>
  typeof error === 'object' && error !== null ? verifies.get(error) : undefined;

export type NamedFile = { label: string | undefined; path: string };

const files = new WeakMap<object, (file: NamedFile) => Refused>();

export const aboutText = (refused: Refused, ofFile: (file: NamedFile) => Refused) => {
  files.set(refused, ofFile);
  return refused;
};

export const aboutFile = (error: unknown, file: NamedFile) =>
  (typeof error === 'object' && error !== null ? files.get(error)?.(file) : undefined) ?? error;
