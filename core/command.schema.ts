import type { z } from 'zod';

export type Schema = z.ZodType;
export type Checked<AnySchema extends Schema> = z.output<AnySchema>;
export type Obj = z.ZodObject<z.core.$ZodShape>;
export type Empty = z.ZodObject<{}>;
type Plain<Value> = string extends keyof Value ? unknown : Value;
export type In<AnySchema extends Obj> = Plain<z.output<AnySchema>>;
export type Given<AnySchema extends Schema> = Plain<z.input<AnySchema>>;
export type Unchecked<AnySchema extends Schema> = [AnySchema] extends [never]
  ? unknown
  : z.input<AnySchema>;
