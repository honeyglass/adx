/**
 * A command as a value, so every feature can name one.
 *
 * Use, UseGiven: how one command takes the global fields.
 * Samples: what invoke takes beside the input, what only the test knows of the surroundings.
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

export type Use<T, U> = [U] extends [false]
  ? {}
  : Omit<T, keyof U> & Partial<Pick<T, keyof U & keyof T>>;
/**
 * What a caller passes of the global fields `T` beside the command's own fields `I`: a command
 * with `global: false` refuses each global field it has no own field of that name for, so passing
 * one does not compile.
 */
export type UseGiven<T, U, I> = [U] extends [false]
  ? { [K in Exclude<keyof T, keyof I>]?: never }
  : Use<T, U>;

/** What only the test knows of a tool's surroundings, for invoke, run() and conformance. */
export interface Samples<N extends string = string> {
  /** The mocks that answer in place of the servers of their remotes, and of the programs. */
  mocks?: Mock[];
  /** The variables of the call; none of the process reaches it. */
  env?: Record<string, string>;
  /**
   * One directory of files per root, by the root's name, copied into the directory of that root. A
   * root without one starts empty; a name that is no root of the tool is refused.
   */
  seed?: { readonly [K in N]?: string };
  /**
   * The repository's SKILL.md, relative to the test's working directory. Only the check "agent skill"
   * reads it, for a tool that names a `skill`.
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
 * `R` is the answer of a real run, which `next` and `after` get. `L` names the fields with a
 * source in `values`, which a step can list. `Taken` names the options of adx the kind is given,
 * which invoke takes as fields of its input.
 */
export interface Command<
  I extends Obj,
  O,
  G extends Obj = Empty,
  U = {},
  R = O,
  L extends string = never,
  Taken extends keyof AdxFields = never,
> {
  /** Only the global input the command was built for counts in the command table. */
  readonly [builtFor]: (global: G) => G;
  /** The words that call the command, such as `ticket list`. The tool that lists it sets them. */
  readonly name: string;
  readonly [realRun]?: R;
  /** A field the step gives a value is not one it can list, so `.lists` of it does not compile. */
  step<K extends keyof (Given<I> & UseGiven<Given<G>, U, Given<I>>) = never>(
    input?: Pick<Partial<Given<I> & UseGiven<Given<G>, U, Given<I>>>, K>,
  ): CommandStep<Given<I> & UseGiven<Given<G>, U, Given<I>>, Exclude<L, K>>;
  invoke(
    input: Given<I> &
      UseGiven<Given<G>, U, Given<I>> & { readonly [Key in Taken]?: AdxFields[Key] },
    samples?: Samples,
  ): Promise<Answer<O>>;
}

export interface ListCommand<
  I extends Obj,
  T extends Obj,
  G extends Obj = Empty,
  U = {},
  L extends string = never,
> extends Command<I, Listing<In<T>>, G, U, Listing<In<T>>, L, TakenBy['list']> {
  readonly item: T;
}

/** Any list, whatever it takes and lists, as keyOf takes it. */
export type AnyList = ListCommand<any, any, any, any>;
