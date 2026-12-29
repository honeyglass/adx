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
  Unmixed,
  Used,
} from '#core';
import type { Entry } from './command.ts';

export type { AdxFields, Empty, Given, In, Maybe, Obj, TakenBy, UseGiven } from '#core';
export type Field<AnySchema extends Obj> = string extends keyof Checked<AnySchema>
  ? never
  : keyof Checked<AnySchema> & string;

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
export type ResultOf<AnySchema extends Schema> = [Checked<AnySchema>] extends [
  Record<string, never>,
]
  ? {}
  : Checked<AnySchema>;
export type Merged<Planned, Added> = [Added] extends [void] ? Planned : Planned & Added;
export type Either<Planned, Added> = [Added] extends [void] ? Planned : Planned & Partial<Added>;
export type Always = 'input' | 'output' | 'help' | 'dryRun' | 'replace';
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
type SourceTable = { readonly [field: string]: Declared | undefined };
export type Shared = {
  readonly input: Obj;
  readonly values: SourceTable;
  readonly example: unknown;
};

export type Refuse<At extends string> = (...issues: [Issue<At>, ...Issue<At>[]]) => Refused<At>;

interface Common<
  Input extends Obj,
  GlobalInput extends Obj,
  Use,
  Result,
  Taken extends keyof AdxFields,
  Lists extends Field<Input>,
> {
  description: string;
  input?: Input & Free<Input, Always | Taken> & Unmixed<Input>;
  example?: Given<Input>;
  global?: Use;
  values?: Values<Input, GlobalInput, Lists>;
  next?: (result: Result, input: All<Input, GlobalInput, Use>) => Step[];
}
export type Exampled<Input extends Obj> =
  {} extends Given<Input> ? unknown : { example: Given<Input> };
export interface ReadSpec<
  Input extends Obj,
  GlobalInput extends Obj,
  Use = {},
  OutputSchema extends Schema = Schema,
  Lists extends Field<Input> = never,
> extends Common<Input, GlobalInput, Use, ResultOf<OutputSchema>, TakenBy['read'], Lists> {
  output: OutputSchema & Unmixed<OutputSchema>;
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
  item: ItemSchema & Unmixed<ItemSchema>;
  key: Field<ItemSchema>;
  fields: Field<ItemSchema>[];
  pageSize?: number;
  run: (
    input: All<Input, GlobalInput, Use>,
    ctx: { page: Page; refuse: Refuse<CommandField<Input, GlobalInput, Use>> },
  ) => Out<Listing<Unchecked<ItemSchema>>, Input, GlobalInput, Use>;
  text?: (item: In<ItemSchema>) => string;
}
export interface PlanSpec<
  Input extends Obj,
  GlobalInput extends Obj,
  Use,
  PlanOutputSchema extends Schema,
> {
  output: PlanOutputSchema & Unmixed<PlanOutputSchema>;
  run: (
    input: All<Input, GlobalInput, Use>,
    ctx: { files: FileWriter; refuse: Refuse<CommandField<Input, GlobalInput, Use>> },
  ) => Out<Unchecked<PlanOutputSchema>, Input, GlobalInput, Use>;
}
export interface ApplySpec<
  Input extends Obj,
  GlobalInput extends Obj,
  Use,
  PlanOutputSchema extends Schema,
  ApplyOutputSchema extends Schema,
> {
  output: ApplyOutputSchema &
    Unmixed<ApplyOutputSchema> &
    Joinable<PlanOutputSchema, ApplyOutputSchema>;
  run: (
    input: All<Input, GlobalInput, Use>,
    ctx: {
      act: Act;
      planned: ResultOf<PlanOutputSchema>;
      refuse: Refuse<CommandField<Input, GlobalInput, Use>>;
    },
  ) => Out<Unchecked<ApplyOutputSchema>, Input, GlobalInput, Use>;
  verify: (input: All<Input, GlobalInput, Use>) => Step;
}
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
  replace?: Replace;
  plan: PlanSpec<Input, GlobalInput, Use, PlanOutputSchema>;
  apply?: ApplySpec<Input, GlobalInput, Use, PlanOutputSchema, ApplyOutputSchema>;
  text?: (result: Either<ResultOf<PlanOutputSchema>, Checked<ApplyOutputSchema>>) => string;
}

type LooseRefuse = { refuse(...issues: [Issue, ...Issue[]]): Refused };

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

export interface Commands<GlobalInput extends Obj> {
  readonly [word: string]: Entry<GlobalInput> | Commands<GlobalInput>;
}
