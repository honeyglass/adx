/**
 * The types of Zod that adx names, under adx's own names, so other files import no Zod.
 *
 * Schema, Checked: any schema an author gives, and the value it answers once it checked one.
 * Obj, Empty: a Zod object, as a command's input is one, and the empty one.
 * In, Given: what a handler gets of an input, and what a caller writes of it.
 * Unchecked: what a handler answers of a schema, before the schema checked it.
 *
 * A key of an object whose keys are any string names no field, so In and Given of such an object
 * are unknown, not every string. Unchecked takes no such step: a handler's answer stands in no
 * intersection, so it keeps the type Zod gives it. An effect without `apply.output` has no schema
 * of what `apply` adds, and `effect()` refuses an `apply` without it itself.
 *
 * @example export type All<I extends Obj, G extends Obj, U> = In<I> & Use<In<G>, U>;
 */
import type { z } from 'zod';
export type Schema = z.ZodType;
export type Checked<S extends Schema> = z.output<S>;
export type Obj = z.ZodObject;
export type Empty = z.ZodObject<{}>;
type Plain<T> = string extends keyof T ? unknown : T;
export type In<S extends Obj> = Plain<z.output<S>>;
export type Given<S extends Schema> = Plain<z.input<S>>;
export type Unchecked<S extends Schema> = [S] extends [never] ? unknown : z.input<S>;
export {};
