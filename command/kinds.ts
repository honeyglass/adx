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
import type {
  EffectSpec,
  Either,
  Empty,
  Field,
  GlobalUse,
  ListSpec,
  Merged,
  Obj,
  ReadSpec,
  Shared,
} from './types.ts';

/** The three kinds of command: read, list and effect. */
export interface Kinds<G extends Obj> {
  /** With `output`, `run` must answer what the schema declares. */
  read<
    I extends Obj = Empty,
    S extends Schema = Schema,
    O extends Checked<S> = Checked<S>,
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: ReadSpec<I, G, O, U, S, L>,
  ): Command<I, O, G, U, O, L>;
  list<
    I extends Obj = Empty,
    T extends Obj = Empty,
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: ListSpec<I, G, T, U, L>,
  ): ListCommand<I, T, G, U, L>;
  /** With `output`, `plan` must answer what the schema declares; with `applied`, `apply` too. */
  effect<
    I extends Obj = Empty,
    SO extends Schema = Schema,
    O extends Checked<SO> = Checked<SO>,
    SA extends Obj = Obj,
    A extends (object | void) & (Obj extends SA ? unknown : Checked<SA>) = void &
      (Obj extends SA ? unknown : Checked<SA>),
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: EffectSpec<I, G, O, A, U, SO, SA, L>,
  ): Command<I, Either<O, A>, G, U, Merged<O, A>, L>;
}

/**
 * Each kind is a property, not a method, so `const { read } = project` keeps its global input.
 */
export class Makers<G extends Obj> implements Kinds<G> {
  readonly #global: Shared | undefined;

  constructor(global: Shared | undefined) {
    this.#global = global;
  }

  readonly read = <
    I extends Obj = Empty,
    S extends Schema = Schema,
    O extends Checked<S> = Checked<S>,
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: ReadSpec<I, G, O, U, S, L>,
  ) => new CommandValue<I, O, G, U, O, L>('read', spec, this.#global);

  readonly list = <
    I extends Obj = Empty,
    T extends Obj = Empty,
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: ListSpec<I, G, T, U, L>,
  ) => new ListValue<I, T, G, U, L>(spec, this.#global);

  readonly effect = <
    I extends Obj = Empty,
    SO extends Schema = Schema,
    O extends Checked<SO> = Checked<SO>,
    SA extends Obj = Obj,
    A extends (object | void) & (Obj extends SA ? unknown : Checked<SA>) = void &
      (Obj extends SA ? unknown : Checked<SA>),
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: EffectSpec<I, G, O, A, U, SO, SA, L>,
  ) => new CommandValue<I, Either<O, A>, G, U, Merged<O, A>, L>('effect', spec, this.#global);
}

const plain = new Makers<Empty>(undefined);

/** For a tool without global input. A tool with one takes the three from its `global(...)`. */
export const read: Kinds<Empty>['read'] = plain.read;
export const list: Kinds<Empty>['list'] = plain.list;
export const effect: Kinds<Empty>['effect'] = plain.effect;
