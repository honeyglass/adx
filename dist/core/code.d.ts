import type { Root } from './files.ts';
import { Issue } from './issue.ts';
import type { Action } from './answer.action.ts';
export interface Code {
    at<At extends string>(path: At, message: string): Issue<At>;
    at<const At extends string>(path: readonly [At, ...(string | number)[]], message: string): Issue<At>;
    at(root: Root, message: string): Issue<never>;
    at(this: {
        readonly 'an issue needs a message of its own: say what is wrong in this call, the hint of its code says what to do': never;
    }, place: unknown): never;
    issue(message: string): Issue<never>;
    issue(this: {
        readonly 'an issue needs a message of its own: say what is wrong in this call, the hint of its code says what to do': never;
    }): never;
}
type Facts = Readonly<{
    code: string;
    action: Action;
    hint: string;
}>;
export declare function code(name: string, action: Action, hint: string): Code;
export declare const codesMade: () => readonly Code[];
export declare function isCode(value: unknown): value is Code;
export declare function factsOf(declared: Code): Facts;
export {};
