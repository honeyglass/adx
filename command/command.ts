/**
 * A command as a value: what read(), list() and effect() return, and a tool lists in its table.
 *
 * Entry: a command as the command table sees it; only the global input it was made for counts.
 * Command, ListCommand: a command and a list as values.
 * CommandValue, ListValue: the value, with the words that call it, its steps, and invoke, which
 * writes each step as a line.
 * AnyCommand, RealOf, InputOf, GlobalOf: any command, and what its real run answers and takes.
 * runnerOf: the runner behind a value of the table, for the tool; undefined for a group.
 *
 * A command carries only the members of the Command interface; what runs a call stays in a table
 * beside it, so the tool reaches it and an author does not. Its type is that interface, so a type
 * of the class, such as its private runner, never shows in the API.
 *
 * @example const answer = await greet.invoke({ name: 'Ada' });
 */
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

/**
 * `Result` is the answer of a real run, which `next` and `after` get. `Lists` names the fields
 * with a source in `values`, which a step can list. `Taken` names the options of adx the kind is
 * given, which invoke takes as fields of its input.
 */
export interface Command<
  Input extends Obj,
  Output,
  GlobalInput extends Obj = Empty,
  Use = {},
  Result = Output,
  Lists extends string = never,
  Taken extends keyof AdxFields = never,
> {
  /** Only the global input the command was built for counts in the command table. */
  readonly [builtFor]: (global: GlobalInput) => GlobalInput;
  /** The words that call the command, such as `ticket list`. The tool that lists it sets them. */
  readonly name: string;
  readonly [realRun]?: Result;
  /** A field the step gives a value is not one it can list, so `.lists` of it does not compile. */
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

/** @returns the runner of a command, or undefined for a group or any other value */
export const runnerOf = (entry: object) => runners.get(entry);

/** The value read() and effect() make; its runner stays in the table beside it. */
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

  /** The words that call the command, such as `ticket list`. The tool that lists it sets them. */
  get name() {
    return this.#runner.name;
  }

  /** A field the step gives a value is not one it can list, so `.lists` of it does not compile. */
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

  /**
   * Answers as the tool prints it, each step as a line of the tool that lists the command, or only
   * a step for the person while no tool lists it: a refusal and a bug resolve as an answer, never
   * reject. The options of adx the command takes are fields of the input, as on every way without
   * a command line.
   */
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

/** Any command, whatever it takes and answers. */
export type AnyCommand = Command<any, any, any, any, any>;
/** The answer of the real run of a command, which `next` and `after` get. */
export type RealOf<From> = From extends Command<any, any, any, any, infer Result> ? Result : never;
/** The input the handler of a command gets, with the global fields it takes. */
export type InputOf<From> =
  From extends Command<infer Input, any, infer GlobalInput, infer Use, any>
    ? All<Input, GlobalInput, Use>
    : never;
/** The global input a command was made for. */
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
