import { $try } from '@honeyglass/utils/ts';
import { answerOfError, builtFor, commandStep, personStep, realRun, writtenAnswer } from '#core';
import type { Answer, CommandStep, Listing, ResolvedStep, Samples } from '#core';
import { lineStep } from './line.ts';
import type { LineStep } from './line.schema.ts';
import { Runner } from './runner.ts';
import type { Kind } from './runner.ts';
import type {
  AdxFields,
  All,
  Empty,
  Given,
  In,
  Obj,
  Shared,
  Spec,
  TakenBy,
  UseGiven,
} from './types.ts';

export interface Command<
  Input extends Obj,
  Output,
  GlobalInput extends Obj = Empty,
  Use = {},
  Result = Output,
  Lists extends string = never,
  Taken extends keyof AdxFields = never,
> {
  readonly [builtFor]: (global: GlobalInput) => GlobalInput;
  readonly name: string;
  readonly [realRun]?: Result;
  step<
    Gives extends keyof (Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>) = never,
  >(
    input?: Pick<Partial<Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>>, Gives>,
  ): CommandStep<
    Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>,
    Exclude<Lists, Gives>
  >;
  invoke(
    input: Given<Input> &
      UseGiven<Given<GlobalInput>, Use, Given<Input>> & {
        readonly [Key in Taken]?: AdxFields[Key];
      },
    samples?: Pick<Samples, 'env' | 'mocks' | 'seed'>,
  ): Promise<Answer<Output, LineStep>>;
}

export interface ListCommand<
  Input extends Obj,
  ItemSchema extends Obj,
  GlobalInput extends Obj = Empty,
  Use = {},
  Lists extends string = never,
> extends Command<
  Input,
  Listing<In<ItemSchema>>,
  GlobalInput,
  Use,
  Listing<In<ItemSchema>>,
  Lists,
  TakenBy['list']
> {
  readonly item: ItemSchema;
}

export interface Entry<GlobalInput extends Obj> {
  readonly [builtFor]: (global: GlobalInput) => GlobalInput;
}

const runners = new WeakMap<object, Runner>();

export const runnerOf = (entry: object) => runners.get(entry);

export class CommandValue<
  Input extends Obj,
  Output,
  GlobalInput extends Obj = Empty,
  Use = {},
  Result = Output,
  Lists extends string = never,
  Taken extends keyof AdxFields = never,
> implements Command<Input, Output, GlobalInput, Use, Result, Lists, Taken> {
  declare readonly [builtFor]: (global: GlobalInput) => GlobalInput;
  declare readonly [realRun]?: Result;
  readonly #runner: Runner;

  constructor(kind: Kind, spec: Spec, global: Shared | undefined) {
    this.#runner = new Runner(kind, spec, global);
    runners.set(this, this.#runner);
  }

  get name() {
    return this.#runner.name;
  }

  step<
    Gives extends keyof (Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>) = never,
  >(
    input?: Pick<Partial<Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>>, Gives>,
  ): CommandStep<
    Given<Input> & UseGiven<Given<GlobalInput>, Use, Given<Input>>,
    Exclude<Lists, Gives>
  > {
    return commandStep(this.#runner, { ...input });
  }

  invoke(
    input: Given<Input> &
      UseGiven<Given<GlobalInput>, Use, Given<Input>> & {
        readonly [Key in Taken]?: AdxFields[Key];
      },
    samples?: Pick<Samples, 'env' | 'mocks' | 'seed'>,
  ): Promise<Answer<Output, LineStep>>;
  async invoke(
    input: unknown,
    samples: Pick<Samples, 'env' | 'mocks' | 'seed'> = {},
  ): Promise<Answer<unknown, LineStep>> {
    const [tool] = this.#runner.call ?? [];
    const write: (step: ResolvedStep) => LineStep =
      tool === undefined ? personStep : step => lineStep(step, tool);
    const { data, error } = await $try(() => this.#runner.through(input, samples, write));
    return error === null ? data.answer : writtenAnswer(answerOfError(error), write).answer;
  }
}

export type AnyCommand = {
  readonly [builtFor]: (global: never) => unknown;
  readonly name: string;
  readonly [realRun]?: unknown;
};
export type RealOf<From> =
  From extends Command<infer Input, infer Output, infer GlobalInput, infer Use, infer Result>
    ? Result
    : never;
export type InputOf<From> =
  From extends Command<infer Input, infer Output, infer GlobalInput, infer Use, infer Result>
    ? All<Input, GlobalInput, Use>
    : never;
export type GlobalOf<From> =
  From extends Entry<infer GlobalInput extends Obj> ? GlobalInput : never;

export class ListValue<
  Input extends Obj,
  ItemSchema extends Obj,
  GlobalInput extends Obj = Empty,
  Use = {},
  Lists extends string = never,
>
  extends CommandValue<
    Input,
    Listing<In<ItemSchema>>,
    GlobalInput,
    Use,
    Listing<In<ItemSchema>>,
    Lists,
    TakenBy['list']
  >
  implements ListCommand<Input, ItemSchema, GlobalInput, Use, Lists>
{
  readonly item: ItemSchema;

  constructor(spec: Spec & { item: ItemSchema }, global: Shared | undefined) {
    super('list', spec, global);
    this.item = spec.item;
  }
}
