/**
 * The types of commands for read, list, effect and global.
 *
 * Obj, Empty, In, Given, UseGiven, InvokeOptions: the types of core/ a command names, passed on.
 * Field, All, Maybe: the fields of a Zod object, and what a handler gets.
 * GlobalUse, Fields: how one command takes the global fields.
 * Merged, Either: the answer of the real run of an effect, and of either run.
 * ResultOf: a result as its schema parsed it, or the handler's own where none is declared.
 * Always, Free: the options adx gives a command, and an input that names none of them.
 * Values, Shared: the sources a command names for its fields, and the global input with its own.
 * Refuse, ReadSpec, ListSpec, EffectSpec: what read(), list() and effect() take.
 * Commands: the command table of a tool.
 * Spec: the same three as adx reads them, one shape for every kind.
 *
 * Each declared type keeps its form, so a later part of adx adds a member and changes none.
 *
 * @example const greet = read({ description: 'greets', input, example: { name: 'Ada' }, run });
 */
import type {
  Act,
  Checked,
  Declared,
  Empty,
  Existing,
  FileWriter,
  Given,
  In,
  Issue,
  Listing,
  ListRef,
  Obj,
  Page,
  Refused,
  Schema,
  Source,
  Step,
  Use,
} from '#core';
import type { Entry } from './command.ts';

export type { Empty, Given, In, InvokeOptions, Obj, UseGiven } from '#core';
export type Maybe<T> = T | Promise<T>;
// A schema without named fields (the empty global) has no field, not every string.
export type Field<S extends Obj> = string extends keyof Checked<S>
  ? never
  : keyof Checked<S> & string;

/**
 * How one command uses the tool's global fields: all of them as declared (the default),
 * none (`false`, such as `whoami`), or some made optional (`{ project: 'optional' }`).
 */
export type GlobalUse<G extends Obj> = false | { readonly [K in Field<G>]?: 'optional' };
type GlobalField<G extends Obj, U> = [U] extends [false] ? never : Field<G>;
export type All<I extends Obj, G extends Obj, U> = In<I> & Use<In<G>, U>;
export type Fields<I extends Obj, G extends Obj, U> = Field<I> | GlobalField<G, U>;
type Out<O, I extends Obj, G extends Obj, U> = Maybe<O | Refused<Fields<I, G, U>>>;
/**
 * A handler answers the input form of its schema, and adx answers what the schema makes of it, so
 * a default or a transform applies. Without a schema, the bare Schema or Obj a kind defaults to,
 * the handler's own type holds.
 */
export type ResultOf<S extends Schema, O> = Obj extends S ? O : Checked<S>;
/** The answer of a real run: everything `plan` answered, plus what `apply` returns. */
export type Merged<O, A> = [A] extends [void] ? O : O & A;
/** The answer of either run: a dry run lacks what `apply` adds. */
export type Either<O, A> = [A] extends [void] ? O : O & Partial<A>;
/** The options of adx that every command takes. A field of that name would be the same option. */
export type Always = 'input' | 'output' | 'help' | 'dryRun' | 'replace';
/** An input compiles only when no field has the name of an option adx gives the command. */
export type Free<S extends Obj, Taken extends string> = [Extract<keyof Checked<S>, Taken>] extends [
  never,
]
  ? unknown
  : { readonly 'adx gives the command an option of this name': Extract<keyof Checked<S>, Taken> };

export type Values<S extends Obj, G extends Obj = Empty, K extends Field<S> = Field<S>> = {
  [F in K]?: Source<In<S> & In<G>> | Existing<In<S> & In<G>> | ListRef;
};
/** The sources of `values` as adx reads them, whatever input their command types. */
type SourceTable = { readonly [field: string]: Declared | undefined };
/** The global input of a tool, with the sources of its fields. */
export type Shared = {
  readonly input: Obj;
  readonly values: SourceTable;
  readonly example: unknown;
};

export type Refuse<F extends string> = (...issues: [Issue<F>, ...Issue<F>[]]) => Refused<F>;

// the properties every kind of command shares; `Taken` names the options adx gives the kind
interface Common<I extends Obj, G extends Obj, U, R, Taken extends string, L extends Field<I>> {
  description: string;
  input?: I & Free<I, Taken>;
  example?: Given<I>;
  /** Leave out to take every global field as declared. */
  global?: U;
  values?: Values<I, G, L>;
  check?: (input: All<I, G, U>) => Issue<Fields<I, G, U>>[];
  next?: (result: R, input: All<I, G, U>) => Step[];
}
export interface ReadSpec<
  I extends Obj,
  G extends Obj,
  O,
  U = {},
  S extends Schema = Schema,
  L extends Field<I> = never,
> extends Common<I, G, U, ResultOf<S, O>, Always | (Schema extends S ? never : 'fields'), L> {
  /**
   * The schema of the answer. With it the command takes `--fields`, and `schema` shows the answer.
   * A read that answers a long list or a large document needs it.
   */
  output?: S;
  run: (input: All<I, G, U>, ctx: { refuse: Refuse<Fields<I, G, U>> }) => Out<O, I, G, U>;
  text?: (result: ResultOf<S, O>) => string;
}
export interface ListSpec<
  I extends Obj,
  G extends Obj,
  T extends Obj,
  U = {},
  L extends Field<I> = never,
> extends Common<I, G, U, Listing<In<T>>, Always | 'page' | 'fields', L> {
  item: T;
  key: Field<T>;
  fields: Field<T>[];
  pageSize?: number;
  run: (
    input: All<I, G, U>,
    ctx: { page: Page; refuse: Refuse<Fields<I, G, U>> },
  ) => Out<Listing<Given<T>>, I, G, U>;
  text?: (item: In<T>) => string;
}
export interface EffectSpec<
  I extends Obj,
  G extends Obj,
  O,
  A extends object | void,
  U = {},
  SO extends Schema = Schema,
  SA extends Obj = Obj,
  L extends Field<I> = never,
> extends Common<I, G, U, Merged<ResultOf<SO, O>, ResultOf<SA, A>>, Always, L> {
  /** The schema of what `plan` answers, the answer of the dry run. `plan` must answer it. */
  output?: SO;
  /**
   * The schema of what `apply` adds, an object. `apply` must answer it, and `schema` shows the
   * answer of either run, with its keys optional.
   */
  applied?: SA;
  /**
   * Every effect takes `--replace`. `false` switches the option off, and `schema` does not list it.
   * `'always'` switches it off too, and is for a command that writes derived files, ones the tool
   * builds again from what it stores: every `files.write` of the command replaces an existing file
   * without the option, and `schema` shows it.
   */
  replace?: false | 'always';
  /** Runs every check and stages every file. Its answer is the answer of the dry run. */
  plan: (
    input: All<I, G, U>,
    ctx: { files: FileWriter; refuse: Refuse<Fields<I, G, U>> },
  ) => Out<O, I, G, U>;
  /**
   * Only for a send or another effect that is no file. It returns what the real run adds;
   * adx answers `{ ...planned, ...applied }`.
   */
  apply?: (
    input: All<I, G, U>,
    ctx: { act: Act; planned: ResultOf<SO, O>; refuse: Refuse<Fields<I, G, U>> },
  ) => Out<A, I, G, U>;
  /** The call that shows whether a send took effect. adx refuses to start when `apply` stands without it. */
  verify?: (input: All<I, G, U>) => Step;
  text?: (result: Either<ResultOf<SO, O>, ResultOf<SA, A>>) => string;
}

/** The refuse of any handler, as a method, so the refuse of each typed spec fits it. */
type LooseRefuse = { refuse(...issues: [Issue, ...Issue[]]): Refused };

/**
 * A spec of any kind as adx reads it. Its handlers are methods, whose parameters TypeScript
 * compares both ways, so each typed spec of the declared API fits it without a cast; the
 * checks of the input stand before every handler call.
 */
export interface Spec {
  readonly description: string;
  readonly input?: Obj;
  readonly example?: unknown;
  readonly global?: unknown;
  readonly values?: SourceTable;
  readonly output?: Schema;
  readonly applied?: Obj;
  readonly item?: Obj;
  readonly key?: string;
  readonly fields?: readonly string[];
  readonly pageSize?: number;
  readonly replace?: false | 'always';
  check?(input: unknown): readonly Issue[];
  run?(input: unknown, ctx: LooseRefuse & { page?: Page }): unknown;
  plan?(input: unknown, ctx: LooseRefuse & { files?: FileWriter }): unknown;
  apply?(input: unknown, ctx: LooseRefuse & { act: Act; planned: unknown }): unknown;
  verify?(input: unknown): Step;
  text?(result: unknown): string;
  next?(result: unknown, input: unknown): readonly Step[];
}

/** The command table: a key is one word of the call, and a nested table is a group. */
export interface Commands<G extends Obj> {
  readonly [word: string]: Entry<G> | Commands<G>;
}
