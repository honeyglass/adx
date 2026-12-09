/**
 * A refusal of adx: a RefusalError that carries the issues of the answer.
 *
 * Refused: the error a refusal throws or a handler returns.
 * refusedWith, refuse: the refusal of adx's own issues, such as an unknown command, and the one
 * refuse of every handler and source.
 * placedAnew: a refusal with its issues placed anew, its kind kept.
 * NOTHING_CHANGED, UNKNOWN_STATE: a call refused before it changed anything, and one whose
 * changes nobody knows.
 * withVerify, verifyOf: the step that shows what `apply` left, kept beside a refusal out of it.
 * aboutText, aboutFile: a refusal of a stored text, and the same refusal said of its file.
 *
 * @example return refusalAnswer(refusedWith([schema.at('name')], NOTHING_CHANGED));
 */
import { readRefusal, RefusalError } from '@honeyglass/utils/ts';
import type { Refusal } from '@honeyglass/utils/ts';
import { actionOfIssue } from './issue.ts';
import type { Issue } from './issue.ts';
import type { Step } from './step.ts';

export const NOTHING_CHANGED = 'Nothing was changed.';

/** What an error left when nobody said: adx cannot know what the call changed before it. */
export const UNKNOWN_STATE = 'The call stopped at an error; what it changed before is not known.';

export class Refused<P extends string = string> extends RefusalError {
  readonly issues: readonly Issue<P>[];

  constructor(r: Refusal, issues: readonly Issue<P>[] = []) {
    super(r);
    this.issues = issues;
  }
}

/**
 * @param issues - the issues of one call, at least one
 * @param state - what the call left, as whole sentences
 * @param cause - the error that led to the refusal, kept whole
 * @returns the refusal, with the action of its first issue
 */
export function refusedWith<P extends string>(
  issues: readonly [Issue<P>, ...Issue<P>[]],
  state: string,
  cause?: unknown,
) {
  return refusedAs(actionOfIssue(issues[0]), issues, state, cause);
}

/**
 * Placing an issue changes no action, so the kind of the refusal stays, and a bug stays a bug.
 * Only an issue adx says anew, such as a system error on a path the caller chose, may bring
 * another action to the first place, and the kind then follows it. Nothing reaches the disk
 * before the commit, so a refusal without a state says that nothing was changed.
 *
 * @param refused - the refusal of a use that knows the place of its issues, such as a read of a
 * file a field named
 * @param issues - its issues, placed or said anew, in their order
 * @param cause - the error the refusal stands for
 * @returns the refusal with those issues
 */
export function placedAnew<P extends string>(
  refused: Refused,
  issues: readonly [Issue<P>, ...Issue<P>[]],
  cause: unknown,
) {
  const [was] = refused.issues;
  const kept = was !== undefined && actionOfIssue(was) === actionOfIssue(issues[0]);
  const kind = kept ? refused.kind : actionOfIssue(issues[0]);
  const state = readRefusal(refused.message)?.state ?? NOTHING_CHANGED;
  return refusedAs(kind, issues, state, cause);
}

function refusedAs<P extends string>(
  kind: Refusal['kind'],
  issues: readonly [Issue<P>, ...Issue<P>[]],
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

/**
 * The one refuse of every handler and every source: what was refused stopped before adx changed
 * anything, and the refusal has the action of its first issue.
 *
 * @param issues - the issues of the refusal, at least one
 * @returns the refusal, which a handler or a source returns
 */
export const refuse = <P extends string>(...issues: [Issue<P>, ...Issue<P>[]]) =>
  refusedWith(issues, NOTHING_CHANGED);

const verifies = new WeakMap<object, Step>();

/**
 * The tool names the verify only when a request of the call may have taken effect, which only it
 * knows, so the runner keeps the step beside the refusal and changes none of its issues.
 *
 * @param error - a refusal out of `apply`
 * @param step - the verify of the command, for the input of the call
 */
export const withVerify = (error: object, step: Step) => void verifies.set(error, step);

/** @returns the verify kept beside a refusal, or undefined */
export const verifyOf = (error: unknown) =>
  typeof error === 'object' && error !== null ? verifies.get(error) : undefined;

/** A file as a refusal names it: by its label when it has one, such as "The friend x.json". */
export type NamedFile = { label: string | undefined; path: string };

const files = new WeakMap<object, (file: NamedFile) => Refused>();

/**
 * A stored kind reads a text and knows no file, so the reader of the file says it again of the
 * file: the person has to find the file to fix it.
 *
 * @param refused - the refusal of the text
 * @param ofFile - the same refusal said of a file, by its label, or by its path when it has none
 * @returns the refusal of the text
 */
export const aboutText = (refused: Refused, ofFile: (file: NamedFile) => Refused) => {
  files.set(refused, ofFile);
  return refused;
};

/**
 * @param error - a refusal of a stored text, or any error
 * @param file - the file the text came from, its label and its path
 * @returns the refusal said of the file, or the error as it came
 */
export const aboutFile = (error: unknown, file: NamedFile) =>
  (typeof error === 'object' && error !== null ? files.get(error)?.(file) : undefined) ?? error;
