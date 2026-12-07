/**
 * Steps after a command, given where the tool is put together, for a step that crosses directories.
 *
 * After, after: the steps that follow one command or each command of a list.
 * followsOf: the commands an after follows, and its function, for the tool.
 *
 * Nothing is checked when after() is called: the call checks that the tool lists each command.
 *
 * @example tool({ ..., next: [after(whoami, () => [tickets.step()])] });
 */
import type { Step } from '../core/index.ts';
import type { AnyCommand, Command, GlobalOf, InputOf, RealOf } from './command.ts';
import type { All, Obj } from './types.ts';
declare const follows: unique symbol;
export interface After<G extends Obj> {
    readonly [follows]: (global: G) => G;
}
/** The function as a method, so the one of every typed after fits it without a cast. */
type Follows = {
    commands: readonly object[];
    next(result: unknown, input: unknown): readonly Step[];
};
/** @returns the commands and the function of an after, or undefined for any other value */
export declare const followsOf: (value: object) => Follows | undefined;
/**
 * Next steps for a command, given where the tool is put together. They follow the steps of the
 * command's own `next`. For a step to a command that the command's own directory does not import.
 */
export declare function after<I extends Obj, O, G extends Obj, U, R>(command: Command<I, O, G, U, R>, next: (result: R, input: All<I, G, U>) => Step[]): After<G>;
/** The same steps after each command of a list. `next` must fit every command of the list. */
export declare function after<const C extends readonly [AnyCommand, ...AnyCommand[]]>(commands: C, next: (result: RealOf<C[number]>, input: InputOf<C[number]>) => Step[]): After<GlobalOf<C[number]>>;
export {};
