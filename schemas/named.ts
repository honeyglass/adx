import { schemasAlong } from '#core';
import type { SchemaPlace } from '#core';
import type { Schemas } from './json.schema.ts';

export function schemaNameAt(schemas: Schemas, place: SchemaPlace) {
  const named = place.named === undefined ? [] : [place.named];
  const along = [...named, ...schemasAlong(place.root, place.value, place.below)];
  return along
    .toReversed()
    .map(schema => Object.keys(schemas).find(name => schemas[name] === schema))
    .find(name => name !== undefined);
}
