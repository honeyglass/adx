/**
 * The types of commands for read, list, effect and global.
 *
 * Obj, Empty, In, Given, UseGiven, AdxFields, TakenBy: the types of core/ a command names,
 * passed on.
 * Field, All, Maybe: the fields of a Zod object, and what a handler gets.
 * GlobalUse, CommandField: how one command takes the global fields.
 * Merged, Either: the answer of the real run of an effect, and of either run.
 * ResultOf: a result as its schema parsed it.
 * Always, Free: the options adx gives a command, and an input that names none of them.
 * Values, Shared: the sources a command names for its fields, and the global input with its own.
 * Refuse, ReadSpec, ListSpec, EffectSpec: what read(), list() and effect() take.
 * Exampled: the example a spec names once its own input has a required field.
 * PlanSpec, ApplySpec, Joinable: the two groups of an effect, and when their answers join.
 * Commands: the command table of a tool.
 * Spec: the same three as adx reads them, one shape for every kind.
 *
 * Each declared type keeps its form, so a later part of adx adds a member and changes none.
 *
 * @example const greet = read({ description: 'greets', input, example: { name: 'Ada' }, run });
 */
import type {
  Act,
  AdxFields,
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
  Maybe,
  Obj,
  Page,
  Refused,
  Schema,
  Source,
  Step,
  TakenBy,
  Unchecked,
  Used,
} from '#core';
import type { Entry } from './command.ts';

export type { AdxFields, Empty, Given, In, Maybe, Obj, TakenBy, UseGiven } from '#core';
// A schema without named fields (the empty global) has no field, not every string.
export type Field<AnySchema extends Obj> = string extends keyof Checked<AnySchema>
  ? never
  : keyof Checked<AnySchema> & string;

/**
 * How one command uses the tool's global fields: all of them as declared (the default),
 * none (`false`, such as `whoami`), or some made optional (`{ project: 'optional' }`).
 */
export type GlobalUse<GlobalInput extends Obj> =
  false | { readonly [Key in Field<GlobalInput>]?: 'optional' };
type GlobalField<GlobalInput extends Obj, Use> = [Use] extends [false] ? never : Field<GlobalInput>;
export type All<Input extends Obj, GlobalInput extends Obj, Use> = In<Input> &
  Used<In<GlobalInput>, Use>;
export type CommandField<Input extends Obj, GlobalInput extends Obj, Use> =
  Field<Input> | GlobalField<GlobalInput, Use>;
type Out<Returned, Input extends Obj, GlobalInput extends Obj, Use> = Maybe<
  Returned | Refused<CommandField<Input, GlobalInput, Use>>
>;
/** A result as its schema parsed it; an object without fields has none to read. */
export type ResultOf<AnySchema extends Schema> = [Checked<AnySchema>] extends [
  Record<string, never>,
]
  ? {}
  : Checked<AnySchema>;
/** The answer of a real run: everything `plan` answered, plus what `apply` returns. */
export type Merged<Planned, Added> = [Added] extends [void] ? Planned : Planned & Added;
/** The answer of either run: a dry run lacks what `apply` adds. */
export type Either<Planned, Added> = [Added] extends [void] ? Planned : Planned & Partial<Added>;
/** The options of adx that every command takes. A field of that name would be the same option. */
export type Always = 'input' | 'output' | 'help' | 'dryRun' | 'replace';
/** An input compiles only when no field has the name of an option adx gives the command. */
export type Free<Input extends Obj, Taken extends string> = [
  Extract<keyof Checked<Input>, Taken>,
] extends [never]
  ? unknown
  : {
      readonly 'adx gives the command an option of this name': Extract<keyof Checked<Input>, Taken>;
    };

export type Values<
  Input extends Obj,
  GlobalInput extends Obj = Empty,
  Lists extends Field<Input> = Field<Input>,
> = {
  [Key in Lists]?:
    Source<In<Input> & In<GlobalInput>> | Existing<In<Input> & In<GlobalInput>> | ListRef;
};
/** The sources of `values` as adx reads them, whatever input their command types. */
type SourceTable = { readonly [field: string]: Declared | undefined };
/** The global input of a tool, with the sources of its fields. */
export type Shared = {
  readonly input: Obj;
  readonly values: SourceTable;
  readonly example: unknown;
};

export type Refuse<At extends string> = (...issues: [Issue<At>, ...Issue<At>[]]) => Refused<At>;

// the properties every kind of command shares; `Taken` names the options adx gives the kind,
// which invoke takes as fields, and no field takes their names nor those of `Always`
interface Common<
  Input extends Obj,
  GlobalInput extends Obj,
  Use,
  Result,
  Taken extends keyof AdxFields,
  Lists extends Field<Input>,
> {
  description: string;
  input?: Input & Free<Input, Always | Taken>;
  example?: Given<Input>;
  /** Leave out to take every global field as declared. */
  global?: Use;
  values?: Values<Input, GlobalInput, Lists>;
  next?: (result: Result, input: All<Input, GlobalInput, Use>) => Step[];
}
/** A command whose own input has a required field names one valid input: the kit probes with it. */
export type Exampled<Input extends Obj> =
  {} extends Given<Input> ? unknown : { example: Given<Input> };
export interface ReadSpec<
  Input extends Obj,
  GlobalInput extends Obj,
  Use = {},
  OutputSchema extends Schema = Schema,
  Lists extends Field<Input> = never,
> extends Common<Input, GlobalInput, Use, ResultOf<OutputSchema>, TakenBy['read'], Lists> {
  /** The schema of the answer; `schema` shows the answer. */
  output: OutputSchema;
  run: (
    input: All<Input, GlobalInput, Use>,
    ctx: { refuse: Refuse<CommandField<Input, GlobalInput, Use>> },
  ) => Out<Unchecked<OutputSchema>, Input, GlobalInput, Use>;
  text?: (result: ResultOf<OutputSchema>) => string;
}
export interface ListSpec<
  Input extends Obj,
  GlobalInput extends Obj,
  ItemSchema extends Obj,
  Use = {},
  Lists extends Field<Input> = never,
> extends Common<Input, GlobalInput, Use, Listing<In<ItemSchema>>, TakenBy['list'], Lists> {
  item: ItemSchema;
  key: Field<ItemSchema>;
  fields: Field<ItemSchema>[];
  pageSize?: number;
  run: (
    input: All<Input, GlobalInput, Use>,
    ctx: { page: Page; refuse: Refuse<CommandField<Input, GlobalInput, Use>> },
  ) => Out<Listing<Unchecked<ItemSchema>>, Input, GlobalInput, Use>;
  text?: (item: In<ItemSchema>) => string;
}
/** The dry run of an effect: the schema of its answer, and the handler that plans it. */
export interface PlanSpec<
  Input extends Obj,
  GlobalInput extends Obj,
  Use,
  PlanOutputSchema extends Schema,
> {
  /** The schema of what `run` answers, the answer of the dry run. */
  output: PlanOutputSchema;
  /** Runs every check and stages every file. Its answer is the answer of the dry run. */
  run: (
    input: All<Input, GlobalInput, Use>,
    ctx: { files: FileWriter; refuse: Refuse<CommandField<Input, GlobalInput, Use>> },
  ) => Out<Unchecked<PlanOutputSchema>, Input, GlobalInput, Use>;
}
/** The send of an effect: the schema of what it adds, the handler, and the call that shows it. */
export interface ApplySpec<
  Input extends Obj,
  GlobalInput extends Obj,
  Use,
  PlanOutputSchema extends Schema,
  ApplyOutputSchema extends Schema,
> {
  /** The schema of what `run` adds to the answer of plan. */
  output: ApplyOutputSchema & Joinable<PlanOutputSchema, ApplyOutputSchema>;
  /** Only for a send or another effect that is no file; adx answers both answers joined. */
  run: (
    input: All<Input, GlobalInput, Use>,
    ctx: {
      act: Act;
      planned: ResultOf<PlanOutputSchema>;
      refuse: Refuse<CommandField<Input, GlobalInput, Use>>;
    },
  ) => Out<Unchecked<ApplyOutputSchema>, Input, GlobalInput, Use>;
  /** The call that shows whether a send took effect. */
  verify: (input: All<Input, GlobalInput, Use>) => Step;
}
/**
 * apply's output compiles only when it joins plan's into one answer: apply's is a z.object(), so
 * its fields are known, plan's answers an object, no field stands in both, and neither takes
 * other fields, which could replace a checked one. An array is no object whose fields join. A
 * strict object types its other keys as never, so only a key of another type counts as other. The
 * check of a field in both compares the declared fields, the keys without an index signature, so
 * an object without fields declares none, and a catchall of never keeps its own.
 */
export type Joinable<PlanOutputSchema extends Schema, ApplyOutputSchema extends Schema> = [
  ApplyOutputSchema,
] extends [Obj]
  ? (
      [Checked<PlanOutputSchema>] extends [readonly unknown[]]
        ? false
        : [Checked<PlanOutputSchema>] extends [object]
          ? true
          : false
    ) extends true
    ? [
        string extends keyof Checked<PlanOutputSchema> ? Checked<PlanOutputSchema>[string] : never,
      ] extends [never]
      ? [
          string extends keyof Checked<ApplyOutputSchema>
            ? Checked<ApplyOutputSchema>[string]
            : never,
        ] extends [never]
        ? Extract<
            keyof {
              [
                Key in keyof Checked<ApplyOutputSchema> as string extends Key
                  ? never
                  : number extends Key
                    ? never
                    : Key
              ]: never;
            },
            keyof {
              [
                Key in keyof Checked<PlanOutputSchema> as string extends Key
                  ? never
                  : number extends Key
                    ? never
                    : Key
              ]: never;
            }
          > extends infer Both
          ? [Both] extends [never]
            ? unknown
            : { readonly 'plan declares these fields already': Both }
          : never
        : { readonly "apply's output takes other fields, which could replace plan's": never }
      : { readonly "plan's output takes other fields, which apply's could replace": never }
    : {
        readonly "plan's output is no object, which apply's fields join": Checked<PlanOutputSchema>;
      }
  : { readonly "apply's output is no z.object(), whose fields join plan's": never };

export interface EffectSpec<
  Input extends Obj,
  GlobalInput extends Obj,
  Use = {},
  PlanOutputSchema extends Schema = Schema,
  ApplyOutputSchema extends Schema = never,
  Lists extends Field<Input> = never,
  Replace extends false | 'always' | undefined = undefined,
> extends Common<
  Input,
  GlobalInput,
  Use,
  Merged<ResultOf<PlanOutputSchema>, Checked<ApplyOutputSchema>>,
  TakenBy['effect'],
  Lists
> {
  /**
   * Every effect takes `--replace`. `false` switches the option off, and `schema` does not list it.
   * `'always'` switches it off too, and is for a command that writes derived files, ones the tool
   * builds again from what it stores: every `files.write` of the command replaces an existing file
   * without the option, and `schema` shows it. Either way, invoke takes no field `replace`.
   */
  replace?: Replace;
  /** The dry run: what it answers, and the handler that plans it. */
  plan: PlanSpec<Input, GlobalInput, Use, PlanOutputSchema>;
  /**
   * Only for a send: what it adds, the handler, and the call that shows whether it took effect.
   * `schema` shows the answer of either run, with the fields of `apply.output` optional.
   */
  apply?: ApplySpec<Input, GlobalInput, Use, PlanOutputSchema, ApplyOutputSchema>;
  text?: (result: Either<ResultOf<PlanOutputSchema>, Checked<ApplyOutputSchema>>) => string;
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
  readonly item?: Obj;
  readonly key?: string;
  readonly fields?: readonly string[];
  readonly pageSize?: number;
  readonly replace?: false | 'always';
  run?(input: unknown, ctx: LooseRefuse & { page?: Page }): unknown;
  /** A tool without types may give a group as null, so each read of one checks for it. */
  readonly plan?: {
    readonly output?: Schema;
    run?(input: unknown, ctx: LooseRefuse & { files?: FileWriter }): unknown;
  } | null;
  readonly apply?: {
    readonly output?: Schema;
    run?(input: unknown, ctx: LooseRefuse & { act: Act; planned: unknown }): unknown;
    verify?(input: unknown): Step;
  } | null;
  text?(result: unknown): string;
  next?(result: unknown, input: unknown): readonly Step[];
}

/** The command table: a key is one word of the call, and a nested table is a group. */
export interface Commands<GlobalInput extends Obj> {
  readonly [word: string]: Entry<GlobalInput> | Commands<GlobalInput>;
}
