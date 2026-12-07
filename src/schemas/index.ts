/**
 * Schemas: the schemas a caller writes and no command takes whole, and a part checked against one.
 *
 * check: a part of the input checked in the handler, answered as INVALID_INPUT issues.
 * Schemas, jsonSchemaOf: the schemas of a tool, and a schema as JSON Schema, which `schema` prints.
 * bareSchemaOf: a schema as JSON Schema without its metadata, for a stored format's fingerprint.
 * schemaNameAt: the schema an INVALID_INPUT issue lies in, whose schema its command shows.
 *
 * @example import { check, jsonSchemaOf, schemaNameAt } from '../schemas/index.ts';
 */
export { check } from './check.ts';
export { schemaNameAt } from './named.ts';
export { bareSchemaOf, jsonSchemaOf } from './schema.ts';
export type { Schemas } from './schema.ts';
