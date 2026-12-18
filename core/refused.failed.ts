/**
 * Any error as a refusal of adx, and as the answer a call gives for it.
 *
 * refusedOf: the refusal for any error, sorted as the guide's "Errors you did not map" says.
 * failed: the same for an author's effect that is no file and no request.
 * answerOfError, answerOfRefused: the answer of an error or a refusal, and what stderr gets for
 * a bug.
 * saidAnew: the cause of a refusal that says a system error anew, the original kept apart.
 *
 * A refusal of adx keeps its issues. A RefusalError keeps its kind, and its reason and next
 * become the message and hint of one INTERNAL_ERROR issue. Any other error gets the issue that
 * refused.unmapped.ts finds for it, which is INTERNAL_ERROR with action bug for an error adx
 * does not know.
 *
 * @example throw failed('The migration ran up to step 3.', error);
 */
import { causeText, readRefusal, RefusalError, trySync$ } from '@honeyglass/utils/ts';
import { refusalAnswer } from './answer.ts';
import type { AnswerIssue } from './answer.ts';
import { firstIn } from './refused.cause.ts';
import { Issue } from './issue.ts';
import { actionOf } from './answer.action.ts';
import { Refused, refusedWith } from './refused.ts';
import { UNKNOWN_STATE } from './limits.ts';
import { issueOf } from './refused.unmapped.ts';

/**
 * @param state - what the failed call left, as whole sentences on one line
 * @param cause - the error, kept whole as the cause
 * @returns the refusal to throw
 * @throws a bug RefusalError when the state holds a line break or another unsafe character
 */
export function failed(state: string, cause: unknown): Refused {
  return refusedOf(cause, state);
}

/**
 * main(), Command.invoke and called answer every error through it, so all give the same answer.
 *
 * @param error - any thrown value
 * @returns the answer, and for a bug the error chain as text for stderr
 */
export function answerOfError(error: unknown) {
  return answerOfRefused(refusedOf(error));
}

/**
 * An issue holds a step that only a call writes, or a value no maker of a step made, where no call
 * writes it, such as in the refusal of a command no tool lists: writing the issue refuses with a
 * DECLARATION, which the answer carries instead. Its issue holds no step, so it writes, and no
 * caller sees a throw.
 *
 * @param refused - a refusal of adx
 * @param issues - its issues as the answer writes them, the refusal's own by default
 * @returns the answer, and for a bug the error chain as text for stderr
 */
export function answerOfRefused(refused: Refused, issues?: readonly AnswerIssue[]) {
  const written = trySync$(() => refusalAnswer(refused, issues));
  if (written.error instanceof Refused) return answerOfRefused(written.error);
  if (written.error !== null) throw written.error;
  const original = firstIn(refused, link => originals.get(link));
  const kept = original === undefined ? '' : `\nCaused by: ${causeText(original)}`;
  const err = refused.kind === 'bug' ? `${causeText(refused)}${kept}\n` : '';
  return { answer: written.data, err };
}

/**
 * Each system error adx said anew, by the cause it stands behind. A handler that takes the
 * refusal reads no path of a root, but the error stays whole for the answer of a bug, the one
 * place adx shows a cause; it is kept here, which no handler reaches.
 */
const originals = new WeakMap<object, object>();

/**
 * @param said - the message adx says the error with, its path relative to its root
 * @param system - the syscall and code of the system error
 * @param original - the error that held it, kept whole apart from the cause
 * @returns the cause of the refusal: an error with that message, syscall and code, and no path
 */
export function saidAnew(
  said: string,
  system: { syscall: string; code: string },
  original: object,
) {
  const cause = Object.assign(new Error(said), { syscall: system.syscall, code: system.code });
  originals.set(cause, original);
  return cause;
}

/**
 * @param error - any thrown value
 * @param state - what the call left; without it, a refusal's own state
 * @returns the refusal of adx for it, of a kind an answer names as its action
 */
export function refusedOf(error: unknown, state?: string): Refused {
  if (error instanceof Refused && error.issues.length > 0) return restated(error, state);
  if (error instanceof RefusalError) return foreign(error, state);
  return refusedWith([issueOf(error)], state ?? UNKNOWN_STATE, error);
}

function restated(refused: Refused, state: string | undefined) {
  if (state === undefined && refused.kind !== 'blocked') return refused;
  const r = readRefusal(refused.message);
  if (r === undefined) return refusedWith([issueOf(refused)], state ?? UNKNOWN_STATE, refused);
  const refusal = { ...r, kind: actionOf(r.kind), state: state ?? r.state, cause: refused };
  return new Refused(refusal, refused.issues);
}

function foreign(error: RefusalError, state: string | undefined) {
  const r = readRefusal(error.message);
  if (r === undefined) return refusedWith([issueOf(error)], state ?? UNKNOWN_STATE, error);
  const action = actionOf(r.kind);
  const issue = new Issue('INTERNAL_ERROR', undefined, { action, message: r.reason, hint: r.next });
  const refusal = { ...r, kind: action, state: state ?? r.state ?? UNKNOWN_STATE, cause: error };
  return new Refused(refusal, [issue]);
}
