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
  Exampled,
  Field,
  GlobalUse,
  ListSpec,
  Merged,
  Obj,
  ReadSpec,
  ResultOf,
  Shared,
  TakenBy,
} from './types.ts';

/** The three kinds of command: read, list and effect. */
export interface Kinds<GlobalInput extends Obj> {
  /** `run` answers the input form of `output`, and its answer is the output form. */
  read<
    Input extends Obj = Empty,
    OutputSchema extends Schema = Schema,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
  >(
    spec: ReadSpec<Input, GlobalInput, Use, OutputSchema, Lists> & Exampled<Input>,
  ): Command<
    Input,
    ResultOf<OutputSchema>,
    GlobalInput,
    Use,
    ResultOf<OutputSchema>,
    Lists,
    TakenBy['read']
  >;
  list<
    Input extends Obj = Empty,
    ItemSchema extends Obj = Empty,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
  >(
    spec: ListSpec<Input, GlobalInput, ItemSchema, Use, Lists> & Exampled<Input>,
  ): ListCommand<Input, ItemSchema, GlobalInput, Use, Lists>;
  /**
   * `plan.run` answers the input form of `plan.output`, and `apply.run` that of `apply.output`.
   * An effect whose `replace` is `false` or `'always'` takes no `--replace`, so invoke takes no
   * field `replace` of it.
   */
  effect<
    Input extends Obj = Empty,
    PlanOutputSchema extends Schema = Schema,
    ApplyOutputSchema extends Schema = never,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
    Replace extends false | 'always' | undefined = undefined,
  >(
    spec: EffectSpec<Input, GlobalInput, Use, PlanOutputSchema, ApplyOutputSchema, Lists, Replace> &
      Exampled<Input>,
  ): Command<
    Input,
    Either<ResultOf<PlanOutputSchema>, Checked<ApplyOutputSchema>>,
    GlobalInput,
    Use,
    Merged<ResultOf<PlanOutputSchema>, Checked<ApplyOutputSchema>>,
    Lists,
    [Replace] extends [undefined] ? TakenBy['effect'] : Exclude<TakenBy['effect'], 'replace'>
  >;
}

/**
 * Each kind is a property, not a method, so `const { read } = project` keeps its global input.
 */
export class Makers<GlobalInput extends Obj> implements Kinds<GlobalInput> {
  readonly #global: Shared | undefined;

  constructor(global: Shared | undefined) {
    this.#global = global;
  }

  readonly read = <
    Input extends Obj = Empty,
    OutputSchema extends Schema = Schema,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
  >(
    spec: ReadSpec<Input, GlobalInput, Use, OutputSchema, Lists> & Exampled<Input>,
  ) =>
    new CommandValue<
      Input,
      ResultOf<OutputSchema>,
      GlobalInput,
      Use,
      ResultOf<OutputSchema>,
      Lists,
      TakenBy['read']
    >('read', spec, this.#global);

  readonly list = <
    Input extends Obj = Empty,
    ItemSchema extends Obj = Empty,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
  >(
    spec: ListSpec<Input, GlobalInput, ItemSchema, Use, Lists> & Exampled<Input>,
  ) => new ListValue<Input, ItemSchema, GlobalInput, Use, Lists>(spec, this.#global);

  readonly effect = <
    Input extends Obj = Empty,
    PlanOutputSchema extends Schema = Schema,
    ApplyOutputSchema extends Schema = never,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
    Replace extends false | 'always' | undefined = undefined,
  >(
    spec: EffectSpec<Input, GlobalInput, Use, PlanOutputSchema, ApplyOutputSchema, Lists, Replace> &
      Exampled<Input>,
  ) =>
    new CommandValue<
      Input,
      Either<ResultOf<PlanOutputSchema>, Checked<ApplyOutputSchema>>,
      GlobalInput,
      Use,
      Merged<ResultOf<PlanOutputSchema>, Checked<ApplyOutputSchema>>,
      Lists,
      [Replace] extends [undefined] ? TakenBy['effect'] : Exclude<TakenBy['effect'], 'replace'>
    >('effect', spec, this.#global);
}

const plain = new Makers<Empty>(undefined);

/** For a tool without global input. A tool with one takes the three from its `global(...)`. */
export const read: Kinds<Empty>['read'] = plain.read;
export const list: Kinds<Empty>['list'] = plain.list;
export const effect: Kinds<Empty>['effect'] = plain.effect;
