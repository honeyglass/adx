/**
 * A code a tool declares once, with its action and hint, and raises as issues.
 *
 * Code, code: the declared code, and the function that declares it.
 * factsOf: the name, action and hint of a code, as `schema` lists them.
 * codesMade, isCode: every code code() made in the process, in the order it made them, and
 * whether code() made a value.
 *
 * Nothing is checked when code() is called: a tool declares its codes when its files load. Each
 * code() also registers its code in the one registry of the process, so `schema` lists codes a
 * tool never raised. A code is a value of the tool's files and knows no tool, so a test with two
 * tools in one process lists the codes of both in each.
 *
 * Each issue says what is wrong in its call, and the hint of its code what to do, so a raise
 * without a message does not compile. A tool without types still gets one through: the issue it
 * raises is a DECLARATION bug in place of its own, and nothing throws, since a tool may raise one
 * while its files load. So does an issue it places at no field, path or root.
 *
 * @example const noFormal = code('NO_FORMAL_GREETING', 'fix', 'Greet casually');
 */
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
/** The name, action and hint of a code, which no reader changes. */
type Facts = Readonly<{
    code: string;
    action: Action;
    hint: string;
}>;
export declare function code(name: string, action: Action, hint: string): Code;
export declare const codesMade: () => readonly Code[];
/** A code is one that code() made: the one registry of the process knows each. */
export declare function isCode(value: unknown): value is Code;
/**
 * Only code() makes a code, and every caller passes one it made, so a value the table lacks is a
 * bug of adx: it throws, and the one $try of the call answers it as a bug.
 *
 * @throws a TypeError for a value code() did not make
 */
export declare function factsOf(declared: Code): Facts;
export {};
