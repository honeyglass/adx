/**
 * A command as a value, so every feature can name one.
 *
 * Used, UseGiven: how one command takes the global fields.
 * Samples: what only the test knows of the surroundings; invoke takes its env, mocks and seed.
 * AdxFields: the options of adx an input may hold as fields, which invoke takes.
 * TakenBy: the options of adx each kind takes beside those every command takes.
 * Command, ListCommand, AnyList: a command and a list as values, and any list, as keyOf takes it.
 * builtFor, realRun: their brands, real symbols, so command/ names them as keys of its class.
 *
 * @example export const keyOf = (list: AnyList) => made(list, 'key');
 */
import type { Answer } from './answer.ts';
import type { Empty, Given, In, Obj } from './command.schema.ts';
import type { Listing } from './command.listing.ts';
import type { Mock } from './remote.ts';
import type { CommandStep } from './step.ts';

export const builtFor: unique symbol = Symbol('builtFor');
export const realRun: unique symbol = Symbol('realRun');

export type Used<GlobalFields, Use> = [Use] extends [false]
  ? {}
  : Omit<GlobalFields, keyof Use> & Partial<Pick<GlobalFields, keyof Use & keyof GlobalFields>>;
/**
 * What a caller passes of `GlobalFields` beside the command's `OwnFields`: a command with
 * `global: false` refuses each global field it has no own field of that name for, so passing one
 * does not compile.
 */
export type UseGiven<GlobalFields, Use, OwnFields> = [Use] extends [false]
  ? { [Key in Exclude<keyof GlobalFields, keyof OwnFields>]?: never }
  : Used<GlobalFields, Use>;

/** What only the test knows of a tool's surroundings, for invoke, run() and conformance. */
export interface Samples<RootName extends string = string> {
  /** The mocks that answer in place of the servers of their remotes, and of the programs. */
  mocks?: Mock[];
  /** The variables of the call; none of the process reaches it. */
  env?: Record<string, string>;
  /**
   * One directory of files per root, by the root's name, copied into the directory of that root. A
   * root without one starts empty; a name that is no root of the tool is refused.
   */
  seed?: { readonly [Key in RootName]?: string };
  /**
   * The repository's SKILL.md, relative to the test's working directory. Only the check "agent
   * skill" reads it, for a tool that names a `skill`.
   */
  skillFile?: string;
}

/** The options of adx a call may hold as fields of its input, each with the type of its value. */
export interface AdxFields {
  dryRun: boolean;
  replace: boolean;
  fields: readonly string[];
  cursor: string;
}

/** The options of adx each kind takes beside those every command takes, by the kind. */
export interface TakenBy {
  read: 'fields';
  list: 'cursor' | 'fields';
  effect: 'dryRun' | 'replace';
}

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
  ): Promise<Answer<Output>>;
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

/** Any list, whatever it takes and lists, as keyOf takes it. */
export type AnyList = ListCommand<any, any, any, any>;
