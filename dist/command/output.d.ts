import type { Issue, Token } from '#core';
import type { Answered } from './answered.ts';
import { OUTPUT_FORMS } from './limits.ts';
export type Form = (typeof OUTPUT_FORMS)[number]['value'];
/**
 * @param tokens - every token of the call
 * @param tool - the name of the tool, the first word of the call that lists the forms
 * @returns the tokens without --output and its value, and the form it forces; or the answer
 * that lists the forms; or the issues of a value outside the list and of a second --output
 */
export declare function formOf(tokens: readonly Token[], tool: string): {
    tokens: Token[];
    form: Form | undefined;
} | {
    answered: Answered;
} | {
    issues: [Issue, ...Issue[]];
};
