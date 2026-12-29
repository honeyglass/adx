import type { Checked, NoFields, Schema } from '#core';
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

export interface Kinds<GlobalInput extends Obj> {
  read<
    Input extends Obj = NoFields,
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
    Input extends Obj = NoFields,
    ItemSchema extends Obj = NoFields,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
  >(
    spec: ListSpec<Input, GlobalInput, ItemSchema, Use, Lists> & Exampled<Input>,
  ): ListCommand<Input, ItemSchema, GlobalInput, Use, Lists>;
  effect<
    Input extends Obj = NoFields,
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

export class Makers<GlobalInput extends Obj> implements Kinds<GlobalInput> {
  readonly #global: Shared | undefined;

  constructor(global: Shared | undefined) {
    this.#global = global;
  }

  readonly read = <
    Input extends Obj = NoFields,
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
    Input extends Obj = NoFields,
    ItemSchema extends Obj = NoFields,
    const Use extends GlobalUse<GlobalInput> = {},
    Lists extends Field<Input> = never,
  >(
    spec: ListSpec<Input, GlobalInput, ItemSchema, Use, Lists> & Exampled<Input>,
  ) => new ListValue<Input, ItemSchema, GlobalInput, Use, Lists>(spec, this.#global);

  readonly effect = <
    Input extends Obj = NoFields,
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

export const read: Kinds<Empty>['read'] = plain.read;
export const list: Kinds<Empty>['list'] = plain.list;
export const effect: Kinds<Empty>['effect'] = plain.effect;
