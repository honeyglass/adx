/**
 * The schema an INVALID_INPUT issue lies in, so its command shows that schema.
 *
 * schemaNameAt: the name of the innermost schema the tool registers along the place of an issue.
 *
 * adx knows a schema by its value: the same value stands in `schemas` and in the input schema, or
 * in the call of check(); a copy, such as one `.describe()` makes, is another value. Of two schemas
 * on the path, the inner one counts.
 *
 * @example const name = schemaNameAt(shell.schemas, place);
 */
import { schemasAlong } from '../core/index.ts';
import type { SchemaPlace } from '../core/index.ts';
import type { Schemas } from './schema.ts';

/**
 * @param schemas - the schemas of the tool
 * @param place - where the issue stands in the schema that failed
 * @returns the name of the innermost registered schema, or undefined when it lies in none
 */
export function schemaNameAt(schemas: Schemas, place: SchemaPlace) {
  const named = place.named === undefined ? [] : [place.named];
  const along = [...named, ...schemasAlong(place.root, place.value, place.below)];
  return along
    .toReversed()
    .map(schema => Object.keys(schemas).find(name => schemas[name] === schema))
    .find(name => name !== undefined);
}
