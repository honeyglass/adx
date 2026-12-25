import { NOTHING_CHANGED, refusalAnswer, refusedWith } from '#core';
export function refused(issues) {
    return { answer: refusalAnswer(refusedWith(issues, NOTHING_CHANGED)) };
}
