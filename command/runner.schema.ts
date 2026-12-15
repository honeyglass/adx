/**
 * What adx reads of a command's Zod schemas: its fields as options, and its input checked.
 *
 * inputOf: the schema of a command with the global fields it takes, first.
 * sharedWithGlobal: the fields of a command the global input would replace.
 * fieldsOf, FieldOf: each field, the option it becomes and the type of its value.
 * parsedBy: the input checked against the schema, or its INVALID_INPUT and NOT_IN_LIST issues.
 * knownOf: the fields a call gave, checked, for a source that gets the input as far as known.
 * enumValuesOf: the values of an enum field, which lists them as a source does.
 * acceptsValue: whether one field of the schema takes a value, for a field a step carries.
 * answerFieldsOf: the fields of an answer that `output` declares, for --fields.
 * resultOf, listingOf: the result an answer may hold, with the keys --fields may cut optional,
 * and the page of a list around its item.
 * checkedResult: the result of a handler parsed by its declared schema, or each place it fails.
 * optionsIn: the options of adx a call without a command line gives as fields of its input.
 *
 * Of command/, only this file imports Zod; types.ts and kinds.ts name a schema by core's names.
 * It decides what Zod leaves open: which option a field becomes, by an allow-list of types, that
 * the global fields come first, that an unknown key or a line break stands before Zod's own
 * issues, and that a value an enum does not list is NOT_IN_LIST.
 *
 * @example const parsed = parsedBy(inputOf(spec, global), { name: 'Ada' });
 */
import { z } from 'zod';
import {
  baseOf,
  brokenLinesIn,
  failuresOf,
  invalidInput,
  isObject,
  layersOf,
  notInListAt,
  placed,
  unknownKeysIn,
} from '#core';
import type { Failure, Issue, OptionType, Path } from '#core';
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

/**
 * The global fields stand first, as in a step line, so adx checks their values first, and a
 * source of an own field gets them checked. The own input keeps its checks and the way it takes
 * other keys. A field of both stays the global one, which the tool refuses at startup.
 *
 * @param spec - the spec of the command
 * @param global - the global input of the tool the command was made for, if any
 * @returns each global field it takes, optional where it says so, then its own input
 */
export function inputOf(spec: Spec, global: Obj | undefined): Obj {
  const own = spec.input ?? EMPTY;
  if (global === undefined || spec.global === false) return own;
  const taken = Object.entries(global.shape).map(([field, schema]) => {
    return [field, isOptionalIn(spec.global, field) ? z.optional(schema) : schema] as const;
  });
  const rest = Object.entries(own.shape).filter(
    ([field]) => Object.hasOwn(global.shape, field) === false,
  );
  return own.clone({ ...own.def, shape: Object.fromEntries([...taken, ...rest]) });
}

/** @returns each field of the command's own input that the global input it takes also has */
export function sharedWithGlobal(spec: Spec, global: Obj | undefined) {
  if (global === undefined || spec.global === false || spec.input === undefined) return [];
  return Object.keys(spec.input.shape).filter(field => Object.hasOwn(global.shape, field));
}

const isOptionalIn = (use: unknown, field: string) =>
  typeof use === 'object' &&
  use !== null &&
  Object.getOwnPropertyDescriptor(use, field)?.value === 'optional';

/** @returns each field of the schema in its order, with the type of its option */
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
    // Zod marks a field that may be left out, by .optional() or a default, and none else.
    required: schema._zod.optin === undefined,
    ...(description === undefined ? {} : { description }),
    ...(defaulted === undefined ? {} : { default: defaulted.def.defaultValue }),
  };
}

// An array of strings or numbers takes its option again; any other array goes in through --input.
function optionOf(base: z.core.$ZodType): { type: OptionType; repeats: boolean } {
  if (base instanceof z.ZodArray === false) return { type: typeOf(base), repeats: false };
  const type = typeOf(baseOf(base.element));
  if (type === 'string' || type === 'number') return { type, repeats: true };
  return { type: 'json', repeats: false };
}

// An allow-list: a type not named here, such as an object or a union, goes in through --input only.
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

/**
 * A key the schema does not name is refused at any depth, never dropped, and so is a line break
 * in a plain string.
 *
 * One INVALID_INPUT issue stands per problem, placed in the schema, and one NOT_IN_LIST issue per
 * value an enum field does not list.
 *
 * @param schema - the input schema of the command
 * @param value - the input of the call
 * @returns the checked input, or the issues: first each unknown key, then Zod's own
 */
export function parsedBy(schema: Obj, value: unknown) {
  const parsed = schema.safeParse(value);
  const unnamed = [...unknownKeysIn(schema, value), ...brokenLinesIn(schema, value)].map(failure =>
    placedIn(schema, value, failure),
  );
  if (parsed.success && unnamed.length === 0) return { data: parsed.data, issues: [] };
  const failed = parsed.success
    ? []
    : parsed.error.issues.flatMap(i => zodIssues(schema, i, value));
  return { data: null, issues: [...unnamed, ...failed] };
}

/**
 * Each field is checked by its own schema, so a rule across fields, which needs them all, waits
 * for the whole input. A field the schema does not name is left out: the call refuses it once
 * its schema runs. A key below a field that the field does not name fails the field.
 *
 * @param schema - the input schema of the command
 * @param given - the fields a call gave, or would hold
 * @returns the fields that pass their schema, checked, with the defaults of those left out, and
 * the issues of the fields that fail
 */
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

/**
 * @param schema - the input schema of the command
 * @param field - a field the schema may not name
 * @returns the values of an enum field, or of a field that holds a list of an enum; else undefined
 */
export function enumValuesOf(schema: Obj, field: string): PossibleValue[] | undefined {
  const shape = Object.hasOwn(schema.shape, field) ? schema.shape[field] : undefined;
  if (shape === undefined) return undefined;
  const base = baseOf(shape);
  const item = base instanceof z.ZodArray ? baseOf(base.element) : base;
  if (item instanceof z.ZodEnum === false) return undefined;
  return item.options.map(option => ({ value: `${option}` }));
}

/**
 * A value an enum field does not list is a value outside its list, as for a source of `values`
 * (rule 13). Every other issue is INVALID_INPUT, placed in the input, so the tool names the schema
 * its part lies in.
 */
function zodIssues(schema: Obj, issue: z.core.$ZodIssue, value: unknown): Issue[] {
  const listed = listedPath(schema, issue.path);
  if (issue.code === 'invalid_value' && listed !== undefined) {
    return [notInListAt(listed, valueAt(value, listed))];
  }
  return failuresOf(issue).map(failure => placedIn(schema, value, failure));
}

const placedIn = (schema: Obj, value: unknown, { below, message }: Failure) =>
  placed(schemaIssue(below, message), { root: schema, value, below });

// The path of an enum field, or of one value of a field that holds a list of an enum.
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

// An issue at the root of the input names no field, so it has no path.
function schemaIssue(path: readonly (string | number)[], message: string): Issue {
  const [field, ...below] = path;
  return typeof field === 'string'
    ? invalidInput.at([field, ...below], message)
    : invalidInput.issue(message);
}

/**
 * @param schema - the input schema of the command
 * @param field - the field, which the schema may not name
 * @param value - the value as a caller writes it
 * @returns true when the schema names the field and its schema takes the value
 */
export function acceptsValue(schema: Obj, field: string, value: unknown) {
  const shape = Object.hasOwn(schema.shape, field) ? schema.shape[field] : undefined;
  if (shape === undefined || brokenLinesIn(shape, value).length > 0) return false;
  return z.safeParse(shape, value).success;
}

/**
 * An allow-list: only a layer that keeps the form of the value is looked through, and an array
 * to its element. Behind any other, such as a pipe, a transform or a kind nobody listed, the value
 * may take another form, so it has no fields to cut. A transform on a field changes nothing: the
 * object stands, and its keys are cut.
 *
 * @param output - the schema of the answer of a read
 * @returns the fields of an object answer, or of each item of a list answer, with their texts
 */
export function answerFieldsOf(output: z.core.$ZodType): PossibleValue[] {
  const base = baseOf(output);
  const along =
    base instanceof z.ZodArray
      ? [...layersOf(output), ...layersOf(base.element)]
      : layersOf(output);
  const item = along.at(-1);
  const kept = along
    .slice(0, -1)
    .every(
      layer =>
        layer === base ||
        layer instanceof z.ZodOptional ||
        layer instanceof z.ZodNullable ||
        layer instanceof z.ZodReadonly ||
        layer instanceof z.ZodDefault ||
        layer instanceof z.ZodPrefault ||
        layer instanceof z.ZodCatch ||
        layer instanceof z.ZodNonOptional,
    );
  if (kept === false || item instanceof z.ZodObject === false) return [];
  return fieldsOf(item).map(({ field, description }) => ({
    value: field,
    ...(description === undefined ? {} : { description }),
  }));
}

/**
 * --fields and the outline of a list cut keys away, so each key of an object the result holds is
 * optional. A read is cut exactly where answerFieldsOf finds the fields --fields offers, at the
 * result or at the element of an array; where it finds none, `output` stands whole. Of the layers
 * around the result and the element only optional and nullable come back, since readonly,
 * default, prefault and catch add no value to an output; each description stays. A dry run lacks
 * what `apply` adds, so the keys of `applied` are optional beside those of `output`.
 *
 * @param spec - the spec of the command
 * @param kind - its kind
 * @returns the schema of the result an answer of the command may hold; any value for a read
 * without `output`, and for an effect that declares not what each of its runs answers
 */
export function resultOf(spec: Spec, kind: Kind): z.ZodType {
  if (kind === 'list' && spec.item !== undefined) return listingOf(partialOf(spec.item));
  if (kind === 'effect' && spec.apply === undefined) return spec.output ?? z.unknown();
  if (kind === 'effect') {
    const { output, applied } = spec;
    if (output === undefined || isObject(output) === false || applied === undefined) {
      return z.unknown();
    }
    return z.object({ ...output.shape, ...partialOf(applied).shape });
  }
  const output = kind === 'read' ? spec.output : undefined;
  if (output === undefined) return z.unknown();
  if (answerFieldsOf(output).length === 0) return output;
  // the layers answerFieldsOf passes, outermost first: those of the result, then of the element
  const base = baseOf(output);
  const along =
    base instanceof z.ZodArray
      ? [...layersOf(output), ...layersOf(base.element)]
      : layersOf(output);
  const object = along.at(-1);
  if (object instanceof z.ZodObject === false) return output;
  return along.slice(0, -1).reduceRight<z.ZodType>((inner, layer) => {
    const kept =
      layer instanceof z.ZodArray
        ? layer.clone({ ...layer.def, element: inner })
        : layer instanceof z.ZodOptional
          ? z.optional(inner)
          : layer instanceof z.ZodNullable
            ? z.nullable(inner)
            : inner;
    // the cut form is no longer the schema of that id, so the id stays behind
    const { id, ...meta } = z.globalRegistry.get(layer) ?? {};
    return Object.keys(meta).length === 0 ? kept : kept.meta(meta);
  }, partialOf(object));
}

/**
 * A key the schema does not declare is a failure, at any depth: a loose object drops it, which
 * unknownKeysIn names, and a strict one reports it as unrecognized_keys, never both. The words of
 * the failure are the result's own, so they name the property that declares the schema.
 *
 * @param schema - the declared schema: output, the listing of an item, or applied
 * @param value - what the handler answered
 * @param property - the property of the spec that declares the schema
 * @returns the value as the schema parsed it, with a default or a transform applied, and each
 * place where the value fails it
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export function checkedResult(
  schema: z.core.$ZodType,
  value: unknown,
  property: 'output' | 'item' | 'applied',
): { data: unknown; failures: Failure[] } {
  const parsed = z.safeParse(schema, value);
  const issues = parsed.success ? [] : parsed.error.issues;
  const undeclared = [
    ...unknownKeysIn(schema, value).map(({ below }) => below),
    ...issues.flatMap(issue =>
      issue.code === 'unrecognized_keys'
        ? issue.keys.map(key => [...issue.path.filter(part => typeof part !== 'symbol'), key])
        : [],
    ),
  ].map(below => ({ below, message: `${property} declares no field ${below.at(-1)}` }));
  const failures = issues.filter(issue => issue.code !== 'unrecognized_keys').flatMap(failuresOf);
  return { data: parsed.success ? parsed.data : undefined, failures: [...undeclared, ...failures] };
}

/**
 * @param item - the schema of one item of a list
 * @returns the schema of one page of the list
 */
export function listingOf(item: Obj): Obj {
  return z.strictObject({
    items: z.array(item),
    nextCursor: z.string().optional(),
    total: z.number().optional(),
  });
}

// Each key optional, in a clone: .partial() throws on an object with a refinement. Zod keeps the
// metadata per instance, so the clone takes the object's own, but its id: the cut form is no
// longer the schema of that id.
function partialOf(object: Obj): Obj {
  const shape = Object.entries(object.shape).map(([key, schema]) => [key, z.optional(schema)]);
  const cut = object.clone({ ...object.def, shape: Object.fromEntries(shape) });
  const { id, ...meta } = z.globalRegistry.get(object) ?? {};
  return Object.keys(meta).length === 0 ? cut : cut.meta(meta);
}

/**
 * A field of adx is read only as an own property, and the input keeps every other key as it
 * came, so `__proto__` stays a key its schema refuses. A field holding undefined was given, and
 * fails: no field of adx is optional by its value, and `fields` names at least one field, since
 * a call without a command line has no listing of them.
 *
 * @param given - the input of the call, with the options of adx as fields
 * @param taken - the options the command is given, without the dashes, and the roots a call
 * can move
 * @returns the input without them, the options, the directory of each root, and an INVALID_INPUT
 * issue at each field of adx whose value is wrong
 */
export function optionsIn(
  given: Readonly<Record<string, unknown>>,
  taken: { options: readonly string[]; roots: readonly string[] },
): {
  input: Record<string, unknown>;
  options: { dryRun?: boolean; replace?: boolean; page?: string; fields?: string[] };
  directories: Record<string, string>;
  issues: Issue[];
} {
  const schema = z.object({
    dryRun: z.boolean().exactOptional(),
    replace: z.boolean().exactOptional(),
    page: z.string().exactOptional(),
    fields: z.array(z.string()).min(1).exactOptional(),
  });
  const keys = Object.keys(schema.shape).filter(key => taken.options.includes(optionName(key)));
  const names = [...keys, ...taken.roots];
  const input = Object.fromEntries(
    Object.entries(given).filter(([key]) => names.includes(key) === false),
  );
  const picked = names.filter(name => Object.hasOwn(given, name)).map(name => [name, given[name]]);
  // Only the names taken are picked, so every key beyond the four options is a root.
  const parsed = schema.catchall(z.string()).safeParse(Object.fromEntries(picked));
  if (parsed.success === false) {
    // The first key of each path is a name of `taken`, so a part below it fails that field.
    const issues = parsed.error.issues.map(({ path, message }) =>
      invalidInput.at([String(path[0])], message),
    );
    return { input, options: {}, directories: {}, issues };
  }
  const { dryRun, replace, page, fields, ...directories } = parsed.data;
  return { input, options: { dryRun, replace, page, fields }, directories, issues: [] };
}
