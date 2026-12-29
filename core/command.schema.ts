import type { z } from 'zod';

declare const zodOfAdx: unique symbol;

// ZodType extends $ZodType and needs the mark of its own: beside an installed zod of the same
// version that an author imports first, TypeScript refuses the schemas of adx's own z without it.
declare module 'zod' {
  interface ZodType<
    out Output = unknown,
    out Input = unknown,
    out Internals extends z.core.$ZodTypeInternals<Output, Input> = z.core.$ZodTypeInternals<
      Output,
      Input
    >,
  > {
    readonly [zodOfAdx]: true;
  }
}

declare module 'zod/v4/core' {
  interface $ZodType<
    O = unknown,
    I = unknown,
    Internals extends z.core.$ZodTypeInternals<O, I> = z.core.$ZodTypeInternals<O, I>,
  > {
    readonly [zodOfAdx]: true;
  }
  interface _$ZodTypeInternals {
    readonly [zodOfAdx]: true;
  }
}

export interface ZodOfAdx<Sentence extends string> {
  readonly [zodOfAdx]: true;
}
type Own =
  ZodOfAdx<"adx takes a schema of its own z alone: import { z } from '@honeyglass/adx/zod'">;

// No method of Zod that takes a type parameter stands here: TypeScript would infer through it and
// run out of memory on the schema of another copy. isOptional tells Zod from Zod Mini.
type Classic = Pick<z.ZodType, 'isOptional'>;
export type Schema = Own & Classic & z.core.$ZodType;
type FieldSentence =
  "adx takes a schema of its own z alone, in each field too: import { z } from '@honeyglass/adx/zod'";
type ForeignFields<Part> = Part extends { readonly shape: infer Shape }
  ? {
      [Key in keyof Shape]: 0 extends 1 & Shape[Key]
        ? never
        : Shape[Key] extends Own
          ? ForeignFields<Shape[Key]>
          : Key;
    }[keyof Shape]
  : never;
export type Unmixed<AnySchema> = [ForeignFields<AnySchema>] extends [never]
  ? unknown
  : { readonly [Key in FieldSentence]: ForeignFields<AnySchema> };
export type Checked<AnySchema extends Schema> = z.output<AnySchema>;
type WithShape<Shape extends z.core.$ZodShape> = Own &
  Classic &
  z.core.$ZodObject<Shape, z.core.$strip> & { readonly shape: Shape };
export type Obj = WithShape<{
  readonly [field: string]: ZodOfAdx<FieldSentence> & z.core.$ZodType;
}>;
export type NoFields = WithShape<{}>;
export type AnyGlobal = z.ZodObject<z.core.$ZodShape>;
export type Empty = z.ZodObject<{}>;
type Plain<Value> = string extends keyof Value ? unknown : Value;
export type In<AnySchema extends Obj> = Plain<z.output<AnySchema>>;
export type Given<AnySchema extends Schema> = Plain<z.input<AnySchema>>;
export type Unchecked<AnySchema extends Schema> = [AnySchema] extends [never]
  ? unknown
  : z.input<AnySchema>;
