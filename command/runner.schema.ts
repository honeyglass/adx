import { z } from 'zod';
import {
  baseOf,
  brokenLinesIn,
  failuresOf,
  invalidInput,
  isObject,
  isRecord,
  layersOf,
  notInListAt,
  unknownKeysIn,
  withSchemaPlace,
} from '#core';
import type { Failure, Issue, OptionType, Path, Schema } from '#core';
import type { PossibleValue } from '#core';
import { optionName } from './argv.ts';
import type { Kind } from './runner.ts';
import type { Obj, Spec } from './types.ts';

export type FieldOf = {
  field: string;
  type: OptionType;
  repeats: boolean;
  required: boolean;
  description?: string;
  default?: unknown;
};

const EMPTY = z.object({});

export function inputOf(spec: Spec, global: Obj | undefined): Obj {
  const own = spec.input ?? EMPTY;
  if (global === undefined || spec.global === false) return own;
  const taken = Object.entries(global.shape).map(([field, schema]) => {
    return [field, isOptionalIn(spec.global, field) ? z.optional(schema) : schema] as const;
  });
  const rest = Object.entries(own.shape).filter(
    ([field]) => Object.hasOwn(global.shape, field) === false,
  );
  return z.clone(own, { ...own._zod.def, shape: Object.fromEntries([...taken, ...rest]) });
}

export function sharedWithGlobal(spec: Spec, global: Obj | undefined) {
  if (global === undefined || spec.global === false || spec.input === undefined) return [];
  return Object.keys(spec.input.shape).filter(field => Object.hasOwn(global.shape, field));
}

const isOptionalIn = (use: unknown, field: string) =>
  typeof use === 'object' &&
  use !== null &&
  Object.getOwnPropertyDescriptor(use, field)?.value === 'optional';

export function fieldsOf(schema: Obj): FieldOf[] {
  return Object.entries(schema.shape).map(([field, value]) => fieldOf(field, value));
}

function fieldOf(field: string, schema: z.core.$ZodType): FieldOf {
  const layers = layersOf(schema);
  const description = layers.map(layer => z.globalRegistry.get(layer)?.description).find(Boolean);
  const defaulted = layers.find(layer => layer instanceof z.ZodDefault);
  return {
    field,
    ...optionOf(baseOf(schema)),
    required: schema._zod.optin === undefined,
    ...(description === undefined ? {} : { description }),
    ...(defaulted === undefined ? {} : { default: defaulted.def.defaultValue }),
  };
}

function optionOf(base: z.core.$ZodType): { type: OptionType; repeats: boolean } {
  if (base instanceof z.ZodArray === false) return { type: typeOf(base), repeats: false };
  const type = typeOf(baseOf(base.element));
  if (type === 'string' || type === 'number') return { type, repeats: true };
  return { type: 'json', repeats: false };
}

function typeOf(base: z.core.$ZodType): OptionType {
  switch (base._zod.def.type) {
    case 'boolean':
      return 'boolean';
    case 'number':
      return 'number';
    case 'string':
    case 'enum':
    case 'literal':
    case 'template_literal':
      return 'string';
    default:
      return 'json';
  }
}

export function parsedBy(schema: Obj, value: unknown) {
  const parsed = z.safeParse(schema, value);
  const unnamed = [...unknownKeysIn(schema, value), ...brokenLinesIn(schema, value)].map(failure =>
    placedIn(schema, value, failure),
  );
  if (parsed.success && unnamed.length === 0) return { data: parsed.data, issues: [] };
  const failed = parsed.success
    ? []
    : parsed.error.issues.flatMap(i => zodIssues(schema, i, value));
  return { data: null, issues: [...unnamed, ...failed] };
}

export function knownOf(schema: Obj, given: Readonly<Record<string, unknown>>) {
  const data: Record<string, unknown> = {};
  const issues: Issue[] = [];
  for (const [field, shape] of Object.entries(schema.shape)) {
    const present = Object.hasOwn(given, field);
    const parsed = z.safeParse(shape, present ? given[field] : undefined);
    const unnamed = present
      ? [
          ...unknownKeysIn(shape, given[field], [field]),
          ...brokenLinesIn(shape, given[field], [field]),
        ]
      : [];
    issues.push(...unnamed.map(failure => placedIn(schema, given, failure)));
    if (parsed.success && unnamed.length === 0 && parsed.data !== undefined) {
      data[field] = parsed.data;
    }
    if (parsed.success || present === false) continue;
    const placed = parsed.error.issues.map(issue => ({ ...issue, path: [field, ...issue.path] }));
    issues.push(...placed.flatMap(issue => zodIssues(schema, issue, given)));
  }
  return { data, issues };
}

export function enumValuesOf(schema: Obj, field: string): PossibleValue[] | undefined {
  const shape = Object.hasOwn(schema.shape, field) ? schema.shape[field] : undefined;
  if (shape === undefined) return undefined;
  const base = baseOf(shape);
  const item = base instanceof z.ZodArray ? baseOf(base.element) : base;
  if (item instanceof z.ZodEnum === false) return undefined;
  return item.options.map(option => ({ value: `${option}` }));
}

function zodIssues(schema: Obj, issue: z.core.$ZodIssue, value: unknown): Issue[] {
  const listed = listedPath(schema, issue.path);
  if (issue.code === 'invalid_value' && listed !== undefined) {
    return [notInListAt(listed, valueAt(value, listed))];
  }
  return failuresOf(issue).map(failure => placedIn(schema, value, failure));
}

const placedIn = (schema: Obj, value: unknown, { below, message }: Failure) =>
  withSchemaPlace(schemaIssue(below, message), { root: schema, value, below });

function listedPath(schema: Obj, path: readonly PropertyKey[]): Path<string> | undefined {
  const [field, index, ...below] = path;
  if (typeof field !== 'string' || below.length > 0) return undefined;
  if (index !== undefined && typeof index !== 'number') return undefined;
  if (enumValuesOf(schema, field) === undefined) return undefined;
  return index === undefined ? [field] : [field, index];
}

function valueAt(value: unknown, path: Path<string>) {
  return path.reduce<unknown>(
    (part, key) => (typeof part === 'object' && part !== null ? Reflect.get(part, key) : undefined),
    value,
  );
}

function schemaIssue(path: readonly (string | number)[], message: string): Issue {
  const [field, ...below] = path;
  return typeof field === 'string'
    ? invalidInput.at([field, ...below], message)
    : invalidInput.issue(message);
}

export function acceptsValue(schema: Obj, field: string, value: unknown) {
  const shape = Object.hasOwn(schema.shape, field) ? schema.shape[field] : undefined;
  if (shape === undefined || brokenLinesIn(shape, value).length > 0) return false;
  return z.safeParse(shape, value).success;
}

export function answerFieldsOf(output: z.core.$ZodType): PossibleValue[] {
  const layers = outputLayersOf(output);
  const base = layers.at(-1);
  const along = base instanceof z.ZodArray ? [...layers, ...outputLayersOf(base.element)] : layers;
  const item = along.at(-1);
  if (item instanceof z.ZodObject === false) return [];
  return fieldsOf(item).map(({ field, description }) => ({
    value: field,
    ...(description === undefined ? {} : { description }),
  }));
}

export function resultOf(spec: Spec, kind: Kind): Schema {
  if (kind === 'list' && spec.item !== undefined) {
    return listingOf(z.union([spec.item, partialOf(spec.item)]));
  }
  if (kind === 'effect' && spec.apply === undefined) return spec.plan?.output ?? z.never();
  if (kind === 'effect') {
    const output = spec.plan?.output;
    const added = spec.apply?.output;
    if (
      output === undefined ||
      isObject(output) === false ||
      added === undefined ||
      isObject(added) === false
    ) {
      return z.never();
    }
    const shape = { ...output.shape, ...partialOf(added).shape };
    return withMetaOf(z.clone(output, { ...output._zod.def, shape }), output);
  }
  const output = kind === 'read' ? spec.output : undefined;
  if (output === undefined) return z.never();
  if (answerFieldsOf(output).length === 0) return output;
  const layers = outputLayersOf(output);
  const base = layers.at(-1);
  const along = base instanceof z.ZodArray ? [...layers, ...outputLayersOf(base.element)] : layers;
  const object = along.at(-1);
  if (object instanceof z.ZodObject === false) return output;
  return along.slice(0, -1).reduceRight<Schema>(
    (inner, layer) => {
      const kept =
        layer instanceof z.ZodArray
          ? z.clone(layer, { ...layer._zod.def, element: inner })
          : layer instanceof z.ZodOptional
            ? z.optional(inner)
            : layer instanceof z.ZodNullable
              ? z.nullable(inner)
              : inner;
      return withMetaOf(kept, layer);
    },
    z.union([object, partialOf(object)]),
  );
}

export function listingOf(item: Schema): Obj {
  return z.strictObject({
    items: z.array(item),
    nextCursor: z.string().optional(),
    total: z.number().optional(),
  });
}

function outputLayersOf(schema: z.core.$ZodType): z.core.$ZodType[] {
  const inner = outputInnerOf(schema);
  return inner === undefined ? [schema] : [schema, ...outputLayersOf(inner)];
}

function outputInnerOf(schema: z.core.$ZodType): z.core.$ZodType | undefined {
  if (
    schema instanceof z.ZodOptional ||
    schema instanceof z.ZodNullable ||
    schema instanceof z.ZodReadonly ||
    schema instanceof z.ZodDefault ||
    schema instanceof z.ZodPrefault ||
    schema instanceof z.ZodCatch ||
    schema instanceof z.ZodNonOptional
  ) {
    return schema.unwrap();
  }
  return schema instanceof z.ZodPipe ? schema.out : undefined;
}

function partialOf(object: Obj): Obj {
  const shape = Object.entries(object.shape).map(
    ([key, schema]) => [key, z.optional(schema)] as const,
  );
  return withMetaOf(
    z.clone(object, { ...object._zod.def, shape: Object.fromEntries(shape) }),
    object,
  );
}

function withMetaOf<AnySchema extends Schema>(
  schema: AnySchema,
  source: z.core.$ZodType,
): AnySchema {
  const { id, ...meta } = z.globalRegistry.get(source) ?? {};
  if (Object.keys(meta).length === 0) return schema;
  const copy = z.clone(schema);
  z.globalRegistry.add(copy, meta);
  return copy;
}

export function optionsIn(
  given: unknown,
  taken: { options: readonly string[]; roots: readonly string[] },
): {
  input: unknown;
  options: { dryRun?: boolean; replace?: boolean; cursor?: string; fields?: string[] };
  directories: Record<string, string>;
  issues: Issue[];
} {
  if (isRecord(given) === false) return { input: given, options: {}, directories: {}, issues: [] };
  const schema = z.object({
    dryRun: z.boolean().exactOptional(),
    replace: z.boolean().exactOptional(),
    cursor: z.string().exactOptional(),
    fields: z.array(z.string()).min(1).exactOptional(),
  });
  const keys = Object.keys(schema.shape).filter(key => taken.options.includes(optionName(key)));
  const names = [...keys, ...taken.roots];
  const input = Object.fromEntries(
    Object.entries(given).filter(([key]) => names.includes(key) === false),
  );
  const picked = names.filter(name => Object.hasOwn(given, name)).map(name => [name, given[name]]);
  const parsed = schema.catchall(z.string()).safeParse(Object.fromEntries(picked));
  if (parsed.success === false) {
    const issues = parsed.error.issues
      .flatMap(failuresOf)
      .map(({ below, message }) => invalidInput.at([String(below[0])], message));
    return { input, options: {}, directories: {}, issues };
  }
  const { dryRun, replace, cursor, fields, ...directories } = parsed.data;
  return { input, options: { dryRun, replace, cursor, fields }, directories, issues: [] };
}
