/**
 * The three kinds of command: read, list and effect, for a tool with or without global input.
 *
 * Kinds, Makers: the three, made for one global input or none, as declared and as a value.
 * read, list, effect: the three for a tool without global input.
 *
 * A command is a value: it runs once a tool lists it in `commands`. Nothing is checked when it
 * is made, since a tool makes its commands when its files load; the call checks them.
 *
 * @example const greet = read({ description: 'greets', input, example: { name: 'Ada' }, run });
 */
import type { Given, Schema } from '#core';
import { CommandValue, ListValue } from './command.ts';
import type { Command, ListCommand } from './command.ts';
import type { EffectSpec, Either, Empty, Field, GlobalUse, ListSpec, Merged, Obj, ReadSpec, ResultOf, Shared } from './types.ts';
/** The three kinds of command: read, list and effect. */
export interface Kinds<G extends Obj> {
    /** With `output`, `run` answers the input form of the schema, and its answer is the output form. */
    read<I extends Obj = Empty, S extends Schema = Schema, O extends (Schema extends S ? unknown : Given<S>) = Schema extends S ? unknown : Given<S>, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ReadSpec<I, G, O, U, S, L>): Command<I, ResultOf<S, O>, G, U, ResultOf<S, O>, L>;
    list<I extends Obj = Empty, T extends Obj = Empty, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ListSpec<I, G, T, U, L>): ListCommand<I, T, G, U, L>;
    /** With `output`, `plan` answers the input form of the schema; with `applied`, `apply` too. */
    effect<I extends Obj = Empty, SO extends Schema = Schema, O extends (Schema extends SO ? unknown : Given<SO>) = Schema extends SO ? unknown : Given<SO>, SA extends Obj = Obj, A extends (object | void) & (Obj extends SA ? unknown : Given<SA>) = void & (Obj extends SA ? unknown : Given<SA>), const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: EffectSpec<I, G, O, A, U, SO, SA, L>): Command<I, Either<ResultOf<SO, O>, ResultOf<SA, A>>, G, U, Merged<ResultOf<SO, O>, ResultOf<SA, A>>, L>;
}
/**
 * Each kind is a property, not a method, so `const { read } = project` keeps its global input.
 */
export declare class Makers<G extends Obj> implements Kinds<G> {
    #private;
    constructor(global: Shared | undefined);
    readonly read: <I extends Obj = Empty, S extends Schema = Schema, O extends (Schema extends S ? unknown : Given<S>) = Schema extends S ? unknown : Given<S>, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ReadSpec<I, G, O, U, S, L>) => CommandValue<I, ResultOf<S, O>, G, U, ResultOf<S, O>, L>;
    readonly list: <I extends Obj = Empty, T extends Obj = Empty, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ListSpec<I, G, T, U, L>) => ListValue<I, T, G, U, L>;
    readonly effect: <I extends Obj = Empty, SO extends Schema = Schema, O extends (Schema extends SO ? unknown : Given<SO>) = Schema extends SO ? unknown : Given<SO>, SA extends Obj = Obj, A extends (object | void) & (Obj extends SA ? unknown : Given<SA>) = void & (Obj extends SA ? unknown : Given<SA>), const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: EffectSpec<I, G, O, A, U, SO, SA, L>) => CommandValue<I, Either<ResultOf<SO, O>, ResultOf<SA, A>>, G, U, Merged<ResultOf<SO, O>, ResultOf<SA, A>>, L>;
}
/** For a tool without global input. A tool with one takes the three from its `global(...)`. */
export declare const read: Kinds<Empty>['read'];
export declare const list: Kinds<Empty>['list'];
export declare const effect: Kinds<Empty>['effect'];
