import { builtFor, realRun } from '#core';
import type { Answer, Command, CommandStep, Listing, ListCommand, Samples } from '#core';
import { Runner } from './runner.ts';
import type { Kind } from './runner.ts';
import type { AdxFields, All, Empty, Given, In, Obj, Shared, Spec, TakenBy, UseGiven } from './types.ts';
export type { Command, ListCommand } from '#core';
export interface Entry<G extends Obj> {
    readonly [builtFor]: (global: G) => G;
}
/** @returns the runner of a command, or undefined for a group or any other value */
export declare const runnerOf: (entry: object) => Runner | undefined;
/** The value read() and effect() make; its runner stays in the table beside it. */
export declare class CommandValue<I extends Obj, O, G extends Obj = Empty, U = {}, R = O, L extends string = never, Taken extends keyof AdxFields = never> implements Command<I, O, G, U, R, L, Taken> {
    #private;
    readonly [builtFor]: (global: G) => G;
    readonly [realRun]?: R;
    constructor(kind: Kind, spec: Spec, global: Shared | undefined);
    /** The words that call the command, such as `ticket list`. The tool that lists it sets them. */
    get name(): string;
    /** A field the step gives a value is not one it can list, so `.lists` of it does not compile. */
    step<K extends keyof (Given<I> & UseGiven<Given<G>, U, Given<I>>) = never>(input?: Pick<Partial<Given<I> & UseGiven<Given<G>, U, Given<I>>>, K>): CommandStep<Given<I> & UseGiven<Given<G>, U, Given<I>>, Exclude<L, K>>;
    /**
     * Answers as the tool prints it: a refusal and a bug resolve as an answer, never reject. The
     * options of adx the command takes are fields of the input, as on every way without a command
     * line.
     */
    invoke(input: Given<I> & UseGiven<Given<G>, U, Given<I>> & {
        readonly [Key in Taken]?: AdxFields[Key];
    }, samples?: Samples): Promise<Answer<O>>;
}
/** Any command, whatever it takes and answers. */
export type AnyCommand = Command<any, any, any, any, any>;
/** The answer of the real run of a command, which `next` and `after` get. */
export type RealOf<C> = C extends Command<any, any, any, any, infer R> ? R : never;
/** The input the handler of a command gets, with the global fields it takes. */
export type InputOf<C> = C extends Command<infer I, any, infer G, infer U, any> ? All<I, G, U> : never;
/** The global input a command was made for. */
export type GlobalOf<C> = C extends Entry<infer G extends Obj> ? G : never;
export declare class ListValue<I extends Obj, T extends Obj, G extends Obj = Empty, U = {}, L extends string = never> extends CommandValue<I, Listing<In<T>>, G, U, Listing<In<T>>, L, TakenBy['list']> implements ListCommand<I, T, G, U, L> {
    readonly item: T;
    constructor(spec: Spec & {
        item: T;
    }, global: Shared | undefined);
}
