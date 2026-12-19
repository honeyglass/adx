/**
 * What a command answers a call: the answer, and the terminal form of its result.
 *
 * Answered: the answer before its way wrote it, the text a person at a terminal reads in place of
 * the result, and what the steps after a success read.
 * refused: the answer of adx's own issues, which stop a call before it changed anything.
 *
 * The text stays a function, so a call through a pipe never runs the author's `text`.
 *
 * @example if (issues.length > 0) return refused(issues);
 */
import { NOTHING_CHANGED, refusalAnswer, refusedWith } from '#core';
import type { Answer, Issue, ResolvedStep } from '#core';

/**
 * `answer` holds each step resolved, which the way the answer leaves through writes in its form.
 * `ran` is set on a success of a command: its whole result, and the input its handler got.
 * `err` is what stderr gets, the error chain of a refusal with action bug.
 */
export type Answered = {
  answer: Answer<unknown, ResolvedStep>;
  text?: (result: unknown) => string;
  ran?: { result: unknown; input: unknown };
  err?: string;
};

/** @param issues - adx's own issues of one call, at least one */
export function refused(issues: readonly [Issue, ...Issue[]]): Answered {
  return { answer: refusalAnswer(refusedWith(issues, NOTHING_CHANGED)) };
}
