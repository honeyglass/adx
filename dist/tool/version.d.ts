import type { Answered } from '../command/index.ts';
import type { Issue, Token } from '../core/index.ts';
import type { Shell } from './tool.ts';
/** The name of the option, which no root may take either. */
export declare const VERSION = "version";
/** @returns whether the call is --version alone, without a value */
export declare function namesVersion(tokens: readonly Token[]): boolean;
/** @returns the version as the result, which a person at a terminal reads alone on its line */
export declare const versionAnswer: (shell: Shell) => Answered;
/**
 * @param tool - the name of the tool
 * @param tokens - every token of the call
 * @param roots - the option of each root a call can move, without its dashes
 * @returns one UNKNOWN_OPTION per option of a root, naming --version alone, when the call is
 * --version beside such options only; none for any other call
 */
export declare function besideVersion(tool: string, tokens: readonly Token[], roots: readonly string[]): Issue[];
