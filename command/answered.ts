import { NOTHING_CHANGED, refusalAnswer, refusedWith } from '#core';
import type { Answer, Issue, ResolvedStep } from '#core';

export type Answered = {
  answer: Answer<unknown, ResolvedStep>;
  text?: (result: unknown) => string;
  ran?: { result: unknown; input: unknown };
  err?: string;
};

export function refused(issues: readonly [Issue, ...Issue[]]): Answered {
  return { answer: refusalAnswer(refusedWith(issues, NOTHING_CHANGED)) };
}
