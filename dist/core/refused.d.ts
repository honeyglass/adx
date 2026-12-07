/**
 * A refusal of adx: a RefusalError that carries the issues of the answer.
 *
 * Refused: the error a refusal throws or a handler returns.
 * refusedWith, refuse: the refusal of adx's own issues, such as an unknown command, and the one
 * refuse of every handler and source.
 * NOTHING_CHANGED, UNKNOWN_STATE: a call refused before it changed anything, and one whose
 * changes nobody knows.
 * withVerify, verifyOf: the step that shows what `apply` left, kept beside a refusal out of it.
 * aboutText, aboutFile: a refusal of a stored text, and the same refusal said of its file.
 *
 * @example return refusalAnswer(refusedWith([schema.at('name')], NOTHING_CHANGED));
 */
import { RefusalError } from '@honeyglass/utils/ts';
import type { Refusal } from '@honeyglass/utils/ts';
import type { Issue } from './issue.ts';
import type { Step } from './step.ts';
export declare const NOTHING_CHANGED = "Nothing was changed.";
/** What an error left when nobody said: adx cannot know what the call changed before it. */
export declare const UNKNOWN_STATE = "The call stopped at an error; what it changed before is not known.";
export declare class Refused<P extends string = string> extends RefusalError {
    readonly issues: readonly Issue<P>[];
    constructor(r: Refusal, issues?: readonly Issue<P>[]);
}
/**
 * @param issues - the issues of one call, at least one
 * @param state - what the call left, as whole sentences
 * @param cause - the error that led to the refusal, kept whole
 * @returns the refusal, with the action of its first issue
 */
export declare function refusedWith<P extends string>(issues: readonly [Issue<P>, ...Issue<P>[]], state: string, cause?: unknown): Refused<P>;
/**
 * The one refuse of every handler and every source: what was refused stopped before adx changed
 * anything, and the refusal has the action of its first issue.
 *
 * @param issues - the issues of the refusal, at least one
 * @returns the refusal, which a handler or a source returns
 */
export declare const refuse: <P extends string>(...issues: [Issue<P>, ...Issue<P>[]]) => Refused<P>;
/**
 * The tool names the verify only when a request of the call may have taken effect, which only it
 * knows, so the runner keeps the step beside the refusal and changes none of its issues.
 *
 * @param error - a refusal out of `apply`
 * @param step - the verify of the command, for the input of the call
 */
export declare const withVerify: (error: object, step: Step) => undefined;
/** @returns the verify kept beside a refusal, or undefined */
export declare const verifyOf: (error: unknown) => Step | undefined;
/** A file as a refusal names it: by its label when it has one, such as "The friend x.json". */
export type NamedFile = {
    label: string | undefined;
    path: string;
};
/**
 * A stored kind reads a text and knows no file, so the reader of the file says it again of the
 * file: the person has to find the file to fix it.
 *
 * @param refused - the refusal of the text
 * @param ofFile - the same refusal said of a file, by its label, or by its path when it has none
 * @returns the refusal of the text
 */
export declare const aboutText: (refused: Refused, ofFile: (file: NamedFile) => Refused) => Refused<string>;
/**
 * @param error - a refusal of a stored text, or any error
 * @param file - the file the text came from, its label and its path
 * @returns the refusal said of the file, or the error as it came
 */
export declare const aboutFile: (error: unknown, file: NamedFile) => unknown;
