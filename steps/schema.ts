/**
 * A step to adx's own command `schema`, which no tool has a value for.
 *
 * schema: the value adx exports, whose step(name) is the step to `schema <name>`.
 * everySchema: the step to `schema` alone, the first step of a tool without `start`.
 *
 * The tool's name is known only when a call answers the step, so #core keeps the name in a table
 * beside the step, as a step to a command keeps its parts; schemaNameOf of #core reads it.
 * Nothing is checked when the step is made, since a tool makes steps when its files load.
 *
 * @example next: (_, { name, kind }) => [schema.step(kind), describe.step({ name })],
 */
import { schemaStep } from '#core';
import type { Step } from '#core';

export const schema = {
  /** @param name - a schema of `schemas`, or a command by its words, such as `profile set` */
  step: (name: string): Step => schemaStep(`shows the schema of ${name}`, name),
};

export const everySchema = schemaStep('shows every command and its input', '');
