/**
 * The steps of adx: what a success names next, and the commands that help with a refusal.
 *
 * schema: a step to `schema`.
 * everySchema: the step to `schema` alone.
 * stepAnswer, Context: a step written out for the call that answers it.
 * #core makes every other step and writes the words of a line; this door passes nothing of it on.
 *
 * @example import { schema, stepAnswer } from '#steps';
 */
export { stepAnswer } from './answer.ts';
export type { Context } from './answer.ts';
export { everySchema, schema } from './schema.ts';
