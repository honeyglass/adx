import type { Code, Issue, Step } from '#core';
import type { AnyCommand, Command, GlobalOf, InputOf, RealOf } from './command.ts';
import type { All, Obj } from './types.ts';
declare const follows: unique symbol;
export interface After<GlobalInput extends Obj> {
    readonly [follows]: (global: GlobalInput) => GlobalInput;
}
/**
 * What an after follows: commands or codes, never both, and its function. The function as a
 * method, so the one of every typed after fits it without a cast. It answers unknown, since one
 * given where the types do not look may answer no list: stepsOfAfter reads it.
 */
type Follows = {
    commands: readonly object[];
    /** The names of the codes, the one every issue of a code carries. */
    codes: readonly string[];
    next(result: unknown, input: unknown): unknown;
};
/**
 * @returns the commands or the codes and the function of an after, or undefined for any other
 * value
 */
export declare const followsOf: (value: object) => Follows | undefined;
/** Every after after() made in the process, in the order it made them; nothing empties it. */
export declare const aftersMade: () => readonly object[];
/**
 * The one check of what the function of an after answers, for the start and for the call: a
 * function given where the types do not look may answer one step alone. Each step of the list is
 * checked where it is written.
 *
 * @param follows - the commands or the codes of an after, and its function
 * @param tool - the name of the tool, which names a command the after follows
 * @param ran - the result and the input of the command it follows; nothing for a code
 * @returns the steps, or the DECLARATION issue of a function that answers no list
 */
export declare function stepsOfAfter(follows: Follows, tool: string, ran?: {
    result: unknown;
    input: unknown;
}): readonly Step[] | Issue;
/**
 * Next steps for a command, given where the tool is put together. They follow the steps of the
 * command's own `next`. For a step to a command that the command's own directory does not import.
 */
export declare function after<Input extends Obj, Output, GlobalInput extends Obj, Use, Result>(command: Command<Input, Output, GlobalInput, Use, Result>, next: (result: Result, input: All<Input, GlobalInput, Use>) => Step[]): After<GlobalInput>;
/** The same steps after each command of a list. `next` must fit every command of the list. */
export declare function after<const Followed extends readonly [AnyCommand, ...AnyCommand[]]>(commands: Followed, next: (result: RealOf<Followed[number]>, input: InputOf<Followed[number]>) => Step[]): After<GlobalOf<Followed[number]>>;
/**
 * Next steps for every issue of a code, behind the issue's own. For a step to a command that the
 * directory which raises the code does not import. A code knows no global input, so its after
 * fits the tool of every global input.
 */
export declare function after(code: Code, next: () => Step[]): After<any>;
/** The same steps for every issue of each code of a list. */
export declare function after(codes: readonly [Code, ...Code[]], next: () => Step[]): After<any>;
export {};
