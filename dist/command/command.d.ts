import { builtFor, realRun } from '#core';
import type { Answer, CommandStep, Listing, Samples } from '#core';
import type { LineStep } from './line.schema.ts';
import { Runner } from './runner.ts';
import type { Kind } from './runner.ts';
import type { AdxFields, All, Empty, Given, In, Obj, Shared, Spec, TakenBy, UseGiven } from './types.ts';
export interface Command<Input extends Obj, Output, GlobalInput extends Obj = Empty, Use = {}, Result = Output, Lists extends string = never, Taken extends keyof AdxFields = never> {
    readonly [builtFor]: (global: GlobalInput) => GlobalInput;
    readonly name: string;
    readonly [realRun]?: Result;
    step<Gives extends keyof (Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>) = never>(input?: Pick<Partial<Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>>, Gives>): CommandStep<Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>, Exclude<Lists, Gives>>;
    invoke(input: Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>> & {
        readonly [Key in Taken]?: AdxFields[Key];
    }, samples?: Pick<Samples, 'env' | 'mocks' | 'seed'>): Promise<Answer<Output, LineStep>>;
}
export interface ListCommand<Input extends Obj, ItemSchema extends Obj, GlobalInput extends Obj = Empty, Use = {}, Lists extends string = never> extends Command<Input, Listing<In<ItemSchema>>, GlobalInput, Use, Listing<In<ItemSchema>>, Lists, TakenBy['list']> {
    readonly item: ItemSchema;
}
export interface Entry<GlobalInput extends Obj> {
    readonly [builtFor]: (global: GlobalInput) => GlobalInput;
}
export declare const runnerOf: (entry: object) => Runner | undefined;
export declare class CommandValue<Input extends Obj, Output, GlobalInput extends Obj = Empty, Use = {}, Result = Output, Lists extends string = never, Taken extends keyof AdxFields = never> implements Command<Input, Output, GlobalInput, Use, Result, Lists, Taken> {
    #private;
    readonly [builtFor]: (global: GlobalInput) => GlobalInput;
    readonly [realRun]?: Result;
    constructor(kind: Kind, spec: Spec, global: Shared | undefined);
    get name(): string;
    step<Gives extends keyof (Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>) = never>(input?: Pick<Partial<Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>>, Gives>): CommandStep<Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>, Exclude<Lists, Gives>>;
    invoke(input: Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>> & {
        readonly [Key in Taken]?: AdxFields[Key];
    }, samples?: Pick<Samples, 'env' | 'mocks' | 'seed'>): Promise<Answer<Output, LineStep>>;
}
export type AnyCommand = {
    readonly [builtFor]: (global: never) => unknown;
    readonly name: string;
    readonly [realRun]?: unknown;
};
export type RealOf<From> = From extends Command<infer Input, infer Output, infer GlobalInput, infer Use, infer Result> ? Result : never;
export type InputOf<From> = From extends Command<infer Input, infer Output, infer GlobalInput, infer Use, infer Result> ? All<Input, GlobalInput, Use> : never;
export type GlobalOf<From> = From extends Entry<infer GlobalInput extends Obj> ? GlobalInput : never;
export declare class ListValue<Input extends Obj, ItemSchema extends Obj, GlobalInput extends Obj = Empty, Use = {}, Lists extends string = never> extends CommandValue<Input, Listing<In<ItemSchema>>, GlobalInput, Use, Listing<In<ItemSchema>>, Lists, TakenBy['list']> implements ListCommand<Input, ItemSchema, GlobalInput, Use, Lists> {
    readonly item: ItemSchema;
    constructor(spec: Spec & {
        item: ItemSchema;
    }, global: Shared | undefined);
}
