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
import type { Checked, Schema } from '#core';
import { CommandValue, ListValue } from './command.ts';
import type { Command, ListCommand } from './command.ts';
import type { EffectSpec, Either, Empty, Exampled, Field, GlobalUse, ListSpec, Merged, Obj, ReadSpec, ResultOf, Shared, TakenBy } from './types.ts';
/** The three kinds of command: read, list and effect. */
export interface Kinds<G extends Obj> {
    /** `run` answers the input form of `output`, and its answer is the output form. */
    read<I extends Obj = Empty, S extends Schema = Schema, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ReadSpec<I, G, U, S, L> & Exampled<I>): Command<I, ResultOf<S>, G, U, ResultOf<S>, L, TakenBy['read']>;
    list<I extends Obj = Empty, T extends Obj = Empty, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ListSpec<I, G, T, U, L> & Exampled<I>): ListCommand<I, T, G, U, L>;
    /** `plan.run` answers the input form of `plan.output`, and `apply.run` that of `apply.output`. */
    effect<I extends Obj = Empty, SO extends Schema = Schema, SA extends Schema = never, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: EffectSpec<I, G, U, SO, SA, L> & Exampled<I>): Command<I, Either<ResultOf<SO>, Checked<SA>>, G, U, Merged<ResultOf<SO>, Checked<SA>>, L, TakenBy['effect']>;
}
/**
 * Each kind is a property, not a method, so `const { read } = project` keeps its global input.
 */
export declare class Makers<G extends Obj> implements Kinds<G> {
    #private;
    constructor(global: Shared | undefined);
    readonly read: <I extends Obj = Empty, S extends Schema = Schema, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ReadSpec<I, G, U, S, L> & Exampled<I>) => CommandValue<I, ResultOf<S>, G, U, ResultOf<S>, L, "fields">;
    readonly list: <I extends Obj = Empty, T extends Obj = Empty, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: ListSpec<I, G, T, U, L> & Exampled<I>) => ListValue<I, T, G, U, L>;
    readonly effect: <I extends Obj = Empty, SO extends Schema = Schema, SA extends Schema = never, const U extends GlobalUse<G> = {}, L extends Field<I> = never>(spec: EffectSpec<I, G, U, SO, SA, L> & Exampled<I>) => CommandValue<I, Either<ResultOf<SO>, Checked<SA>>, G, U, Merged<ResultOf<SO>, Checked<SA>>, L, "replace" | "dryRun">;
}
/** For a tool without global input. A tool with one takes the three from its `global(...)`. */
export declare const read: Kinds<Empty>['read'];
export declare const list: Kinds<Empty>['list'];
export declare const effect: Kinds<Empty>['effect'];
