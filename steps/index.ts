/**
 * The steps of adx: what a success names next, and the commands that help with a refusal.
 *
 * step, schema: a step for the person, and a step to `schema`.
 * everySchema: the step to `schema` alone.
 * schemaNameOf: the name a step to `schema` shows.
 * stepAnswer, Context: a step written out for the call that answers it.
 * lineOf, optionWords: words as one line a shell reads word for word.
 * #core makes every step and writes these words; step, lineOf and optionWords are passed on.
 *
 * @example import { schema, stepAnswer } from '#steps';
 */
export { stepAnswer } from './answer.ts';
export type { Context } from './answer.ts';
export { lineOf, optionWords, schemaNameOf, step } from '#core';
export { everySchema, schema } from './schema.ts';
