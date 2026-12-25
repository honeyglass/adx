import type { Issue, Token } from '#core';
import type { Answered } from './answered.ts';
import { OUTPUT_FORMS } from './limits.ts';
export type Form = (typeof OUTPUT_FORMS)[number]['value'];
export declare function formOf(tokens: readonly Token[], tool: string): {
    tokens: Token[];
    form: Form | undefined;
} | {
    answered: Answered;
} | {
    issues: [Issue, ...Issue[]];
};
