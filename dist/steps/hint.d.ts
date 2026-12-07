/**
 * The command that helps with a code, given where the tool is put together.
 *
 * Hint, hint: the command for every issue of one code, for a command its directory does not import.
 * hintFor: the step of the hint for a code, by the name an issue carries.
 * codeOf: the name of the code a hint stands for, so the tool finds two hints for one code.
 * stepOfHint: the step a hint names, which the start checks before any call.
 *
 * The function gets nothing, so adx can call it without a call. Nothing is checked when hint()
 * is called, since a tool makes its hints when its files load.
 *
 * @example hint(frozen, () => envs.step()),
 */
import type { Code, CommandStep, Step } from '../core/index.ts';
declare const helps: unique symbol;
export interface Hint {
    readonly [helps]: Code;
}
/**
 * @param code - a code the tool declared with code()
 * @param step - the step to the command that helps; a step from step() has no command
 * @returns the hint, which the tool takes in `hints`
 */
export declare function hint(code: Code, step: () => CommandStep<any>): Hint;
/** @returns the name of the code the hint stands for, or undefined for any other value */
export declare const codeOf: (made: Hint) => string | undefined;
/** @returns the step the hint names, or undefined for any other value */
export declare const stepOfHint: (made: Hint) => Step | undefined;
/**
 * @param hints - the hints of the tool, at most one per code, as the start checks
 * @param code - the code of an issue
 * @returns the step of the hint for the code, or undefined when none stands for it
 */
export declare function hintFor(hints: readonly Hint[], code: string): Step | undefined;
export {};
