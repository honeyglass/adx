import type { SchemaPlace } from '#core';
import type { Schemas } from './json.schema.ts';
/**
 * @param schemas - the schemas of the tool
 * @param place - where the issue stands in the schema that failed
 * @returns the name of the innermost registered schema, or undefined when it lies in none
 */
export declare function schemaNameAt(schemas: Schemas, place: SchemaPlace): string | undefined;
