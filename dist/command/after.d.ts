import type { Code, Issue, Step } from '#core';
import type { AnyCommand, Command, GlobalOf, InputOf, RealOf } from './command.ts';
import type { All, Obj } from './types.ts';
declare const follows: unique symbol;
export interface After<GlobalInput extends Obj> {
    readonly [follows]: (global: GlobalInput) => GlobalInput;
}
export interface CodeAfter {
    readonly [follows]: (global: unknown) => never;
}
type Follows = {
    commands: readonly object[];
    codes: readonly string[];
    next(result: unknown, input: unknown): unknown;
};
export declare const followsOf: (value: object) => Follows | undefined;
export declare const aftersMade: () => readonly object[];
export declare function stepsOfAfter(follows: Follows, tool: string, ran?: {
    result: unknown;
    input: unknown;
}): readonly unknown[] | Issue;
export declare function after<Input extends Obj, Output, GlobalInput extends Obj, Use, Result>(command: Command<Input, Output, GlobalInput, Use, Result>, next: (result: Result, input: All<Input, GlobalInput, Use>) => Step[]): After<GlobalInput>;
export declare function after<const Followed extends readonly [AnyCommand, ...AnyCommand[]]>(commands: Followed, next: (result: RealOf<Followed[number]>, input: InputOf<Followed[number]>) => Step[]): After<GlobalOf<Followed[number]>>;
export declare function after(code: Code, next: () => Step[]): CodeAfter;
export declare function after(codes: readonly [Code, ...Code[]], next: () => Step[]): CodeAfter;
export {};
