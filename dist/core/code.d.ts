/**
 * A code a tool declares once, with its action and hint, and raises as issues.
 *
 * Code, code: the declared code, and the function that declares it.
 * factsOf: the name, action and hint of a code, as `schema` lists them.
 * codesMade: every code code() made in the process, in the order it made them.
 *
 * Nothing is checked when code() is called: a tool declares its codes when its files load. Each
 * code() also registers its code in the one registry of the process, so `schema` lists codes a
 * tool never raised. A code is a value of the tool's files and knows no tool, so a test with two
 * tools in one process lists the codes of both in each.
 *
 * @example const noFormal = code('NO_FORMAL_GREETING', 'fix', 'Greet casually');
 */
import type { Root } from './files.ts';
import { Issue } from './issue.ts';
import type { Action } from './answer.action.ts';
export interface Code {
    at<P extends string>(path: P, message?: string): Issue<P>;
    at<const P extends string>(path: readonly [P, ...(string | number)[]], message?: string): Issue<P>;
    at(root: Root, message?: string): Issue<never>;
    issue(message?: string): Issue<never>;
}
export declare function code(name: string, action: Action, hint: string): Code;
export declare const codesMade: () => readonly Code[];
/** An issue without a message repeats the hint of its code, so one issue tells all three. */
export declare function factsOf(declared: Code): {
    code: string;
    action: Action;
    hint: string;
};
