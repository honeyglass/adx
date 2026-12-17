/**
 * What adx reads of a Zod schema in more than one feature: its layers, its parts, and its failures.
 *
 * layersOf, baseOf, schemasIn, schemasAlong, keysOf: a schema's layers and the innermost one, the
 * schemas it holds, those a path passes inside it, and the keys an object of it names.
 * Failure, failuresOf, nearestIssues, unknownKeysIn: one issue of a parse, for a union the issues
 * of the option with the fewest, and each key an object of the schema drops, as the places and
 * messages of INVALID_INPUT issues.
 * checkedBy: a value parsed by a schema, or each place it fails, a key the schema does not declare
 * in the words of the property that declares it.
 * MULTILINE, brokenLinesIn, ID, isId: the marks of multiline() and id(), each plain string of a
 * value that holds a line break or another control character, and whether a field is an id().
 * unknownKindsIn: each place of a schema whose kind the walks cannot look into.
 * isObject: whether a schema is a z.object() itself, with no layer around it.
 * takesOtherKeys: whether an object takes keys it does not name, loose or with a catchall.
 *
 * The input check of a command and check() of a handler both answer INVALID_INPUT, so both say it
 * alike. Zod drops a key an object does not name; adx refuses it, at any depth (rule 15). A kind
 * of schema the walks cannot look into, such as a map or a custom check, is a DECLARATION error,
 * never let through: at startup by unknownKindsIn, and where a value reaches it, as the last
 * line. Of core/, only this file, answer.schema.ts and files.schema.ts call Zod; command.schema.ts
 * names its types for the rest of adx.
 *
 * @example const failures = [...unknownKeysIn(schema, value), ...parsed.error.issues.flatMap(failuresOf)];
 */
import { z } from 'zod';
import type { Obj, Schema } from './command.schema.ts';
import { declaration } from './issues.ts';
import { refusedWith } from './refused.ts';
import { KNOWN_SCHEMA_KINDS, LAYOUT_CHARACTERS, NOT_ONE_LINE, UNKNOWN_STATE } from './limits.ts';

type Part = string | number;

/** A schema with the value it checks. */
type Held = { schema: z.core.$ZodType; value: unknown };

export type Failure = { below: Part[]; message: string };

/** @returns the schema and every schema it wraps, the outermost first */
export function layersOf(schema: z.core.$ZodType): z.core.$ZodType[] {
  const inner = innerOf(schema);
  return inner === undefined ? [schema] : [schema, ...layersOf(inner)];
}

/** @returns the innermost schema, the one that checks the value */
export const baseOf = (schema: z.core.$ZodType): z.core.$ZodType => {
  const inner = innerOf(schema);
  return inner === undefined ? schema : baseOf(inner);
};

// A preprocess checks with the schema after its function; any other pipe with the one before.
function innerOf(schema: z.core.$ZodType) {
  if (
    schema instanceof z.ZodOptional ||
    schema instanceof z.ZodNullable ||
    schema instanceof z.ZodDefault ||
    schema instanceof z.ZodPrefault ||
    schema instanceof z.ZodCatch ||
    schema instanceof z.ZodReadonly ||
    schema instanceof z.ZodNonOptional
  ) {
    return schema.unwrap();
  }
  if (schema instanceof z.ZodPipe)
    return schema.in instanceof z.ZodTransform ? schema.out : schema.in;
  return undefined;
}

/**
 * Every schema a path passes inside a schema, for the schema an INVALID_INPUT issue lies in.
 *
 * @param root - the schema the path starts in, which is not among the answer
 * @param value - the value it checked
 * @param below - the keys and indexes inside it
 * @returns the schemas each part of the path passes, each with the schemas it wraps, and those
 * the root wraps; the walk ends at a part no schema can tell
 */
export function schemasAlong(root: object, value: unknown, below: readonly Part[]): object[] {
  if (root instanceof z.ZodType === false) return [];
  let layers = layersAt(root, value);
  const along: object[] = layers.slice(1).map(({ schema }) => schema);
  for (const part of below) {
    const base = layers.at(-1);
    const child = base === undefined ? undefined : childOf(base.schema, part);
    if (base === undefined || child === undefined) break;
    layers = layersAt(child, valueIn(base.value, part));
    along.push(...layers.map(({ schema }) => schema));
  }
  return along;
}

/**
 * A strict object names its unknown keys in one issue; each becomes a failure at its own place.
 * A union no option of which takes the value fails at each place of its nearest option.
 *
 * @param issue - one issue of a failed parse
 * @returns each place below the parsed value that failed, with its message
 */
export function failuresOf(issue: z.core.$ZodIssue): Failure[] {
  return nearestIssues(issue).flatMap(nearest => {
    const below = nearest.path.filter(part => typeof part !== 'symbol');
    if (nearest.code !== 'unrecognized_keys') return [{ below, message: nearest.message }];
    return nearest.keys.map(key => unknownKey([...below, key]));
  });
}

/**
 * A key the schema does not declare is a failure, at any depth: a loose object drops it, which
 * unknownKeysIn names, and a strict one reports it as unrecognized_keys, never both. Its words
 * name the property that declares the schema, such as output or answer; every other issue keeps
 * the words of failuresOf.
 *
 * @param schema - the declared schema of the value
 * @param value - the value to check, such as the result of a handler
 * @param property - the word the failure of an undeclared key names, such as output or answer
 * @returns the value as the schema parsed it, with a default or a transform applied, and each
 * place where the value fails it
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export function checkedBy(
  schema: z.core.$ZodType,
  value: unknown,
  property: string,
): { data: unknown; failures: Failure[] } {
  const parsed = z.safeParse(schema, value);
  // the nearest option first, so an unknown key inside it is named in the words of the property
  const issues = parsed.success ? [] : parsed.error.issues.flatMap(nearestIssues);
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
 * A union no option of which takes the value says only that; the option that fails with the
 * fewest issues says where.
 *
 * @param issue - one issue of a failed parse
 * @returns the issue alone, or for a union each issue of its nearest option, at its place
 */
export function nearestIssues(issue: z.core.$ZodIssue): z.core.$ZodIssue[] {
  if (issue.code !== 'invalid_union' || issue.errors.length === 0) return [issue];
  const nearest = issue.errors.reduce((best, entry) => (entry.length < best.length ? entry : best));
  return nearest.flatMap(inner =>
    nearestIssues({ ...inner, path: [...issue.path, ...inner.path] }),
  );
}

/**
 * A strict object is left out: Zod refuses its unknown keys itself.
 *
 * An object that declares its other keys, loose or with a catchall, and a record keep them. A
 * union takes the first option that passes the value, a discriminated union the one its key
 * names, a lazy schema the one it makes, an intersection both sides, and a preprocess the schema
 * after it, with the value it makes.
 *
 * @param schema - the schema of the value
 * @param value - the value as the caller gave it
 * @param below - the place of the value inside the one the walk began at
 * @returns one failure per key an object drops, at its place below the value
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export function unknownKeysIn(
  schema: z.core.$ZodType,
  value: unknown,
  below: Part[] = [],
): Failure[] {
  const base = baseAt(schema, value, below);
  if (base.schema instanceof z.ZodIntersection) {
    return droppedByBoth(base.schema, base.value, below);
  }
  const entries = entriesOf(base.schema, base.value);
  return entries.flatMap(([part, item]): Failure[] => {
    const child = childOf(base.schema, part);
    const at = [...below, part];
    if (child !== undefined) return unknownKeysIn(child, item, at);
    return base.schema instanceof z.ZodObject ? [unknownKey(at)] : [];
  });
}

/**
 * The keys an object of the schema names, such as those of a stored format.
 *
 * @returns the keys the object the schema checks names; none for a schema of no object
 */
export function keysOf(schema: z.core.$ZodType) {
  const base = baseOf(schema);
  return base instanceof z.ZodObject ? Object.keys(base.shape) : [];
}

// The parts of a value its schema holds: the items of an array, the keys of an object.
function entriesOf(schema: z.core.$ZodType, value: unknown): [Part, unknown][] {
  const listed = schema instanceof z.ZodArray || schema instanceof z.ZodTuple;
  if (listed && Array.isArray(value)) return value.map((item, index) => [index, item]);
  const keyed = schema instanceof z.ZodObject || schema instanceof z.ZodRecord;
  return keyed && isRecord(value) ? Object.entries(value) : [];
}

/** The check multiline() carries: it lets line breaks and tabs through, and no other control. */
export const MULTILINE = z.refine<string>(
  (text: string) => /\p{Cc}/u.test(text.replace(LAYOUT_CHARACTERS, '')) === false,
  { error: 'the text holds a control character other than a line break or a tab' },
);

/** The check id() carries: an allow-list, since a character not named, such as `.` or `/`, can lead out of a directory. */
export const ID = z.regex(/^[A-Za-z0-9_-]+$/, {
  error: 'an id holds letters, digits, - and _ only',
});

/**
 * Whether a field's schema is an id(), for the start checks.
 *
 * The check stays in the schema through .describe(), .optional() and further checks, and the walk
 * goes through every wrapper, the element of a list, each option of a union and a lazy schema,
 * so it marks the field however the author wrote it. A lazy schema that names itself ends.
 *
 * @returns whether the schema holds a string made by id() as its value, or as an item of it
 */
export function isId(schema: z.core.$ZodType, seen = new Set<z.core.$ZodType>()): boolean {
  const base = baseOf(schema);
  if (seen.has(base)) return false;
  seen.add(base);
  if (base instanceof z.ZodString) return (base._zod.def.checks ?? []).includes(ID);
  if (base instanceof z.ZodArray) return isId(base.element, seen);
  if (base instanceof z.ZodUnion) return base.options.some(option => isId(option, seen));
  if (base instanceof z.ZodLazy) return isId(base.unwrap(), seen);
  return false;
}

/**
 * Only the object itself counts, since its shape is read: an object inside .optional() or another
 * layer has none.
 *
 * @param schema - a schema an author declared
 * @returns whether the schema is a z.object()
 */
export const isObject = (schema: Schema): schema is Obj => schema instanceof z.ZodObject;

/**
 * Only the top of the object counts: a loose object inside one of its fields is that field's own.
 * A strict object has the catchall never, and a plain one none; both take no other key.
 *
 * @param schema - an object an author declared
 * @returns whether the object takes keys it does not name, as z.looseObject() and .catchall() do
 */
export function takesOtherKeys(schema: Obj) {
  const { catchall } = schema._zod.def;
  return catchall !== undefined && catchall instanceof z.ZodNever === false;
}

/**
 * Each plain string of a value that holds a line break or another control character.
 *
 * A plain `z.string()` takes one visible line, so adx refuses a line break or another control
 * character in it, at any depth; `multiline()` carries the mark that lets line breaks and tabs
 * through. The walk takes a union, a lazy schema, an intersection and a preprocess as
 * unknownKeysIn does.
 *
 * @param schema - the schema of the value
 * @param value - the value as the caller gave it
 * @param below - the place of the value inside the one the walk began at
 * @returns one failure per string of a plain z.string() that does not keep to one line
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export function brokenLinesIn(
  schema: z.core.$ZodType,
  value: unknown,
  below: Part[] = [],
): Failure[] {
  const base = baseAt(schema, value, below);
  if (base.schema instanceof z.ZodIntersection) {
    const { left, right } = base.schema._zod.def;
    const failures = [left, right].flatMap(side => brokenLinesIn(side, base.value, below));
    return failures.filter((failure, i) => failures.findIndex(f => samePlace(f, failure)) === i);
  }
  if (typeof base.value === 'string') {
    const broken = isOneLine(base.schema) && NOT_ONE_LINE.test(base.value);
    return broken
      ? [
          {
            below,
            message:
              'the field takes one line, and the value holds a line break or a control character',
          },
        ]
      : [];
  }
  return entriesOf(base.schema, base.value).flatMap(([part, item]) => {
    const child = childOf(base.schema, part);
    return child === undefined ? [] : brokenLinesIn(child, item, [...below, part]);
  });
}

/**
 * @returns the innermost layer the value passes
 * @throws a bug refusal, DECLARATION, for a kind of schema the walks do not know
 */
function baseAt(schema: z.core.$ZodType, value: unknown, below: readonly Part[]): Held {
  const base = layersAt(schema, value).at(-1) ?? { schema, value };
  const kind = base.schema._zod.def.type;
  if (KNOWN_SCHEMA_KINDS.has(kind)) return base;
  const at = below.length === 0 ? 'the value' : below.join('.');
  const message = `the schema at ${at} is a ${kind}, which adx cannot check for unknown keys and line breaks`;
  // the last line behind the start check, such as in check() of a handler that may have sent
  throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
}

/**
 * The start check of the walks: the schema itself, so a kind they do not know shows before any
 * value reaches it. A schema that names itself is walked once.
 *
 * @returns each place of the schema whose kind the walks do not know, with the kind
 */
export function unknownKindsIn(
  schema: z.core.$ZodType,
  below: Part[] = [],
  seen = new Set<z.core.$ZodType>(),
): { below: Part[]; kind: string }[] {
  if (seen.has(schema)) return [];
  seen.add(schema);
  const inner = schema instanceof z.ZodLazy ? schema.unwrap() : innerOf(schema);
  if (inner !== undefined) return unknownKindsIn(inner, below, seen);
  const kind = schema._zod.def.type;
  if (KNOWN_SCHEMA_KINDS.has(kind) === false) return [{ below, kind }];
  return partsOf(schema).flatMap(([part, child]) =>
    unknownKindsIn(child, part === undefined ? below : [...below, part], seen),
  );
}

/**
 * For a start check of a schema adx made, such as a path field without its label: every layer,
 * both sides of a pipe and each part, at its place. A schema that names itself is walked once.
 *
 * @returns each schema the schema holds, itself first, with the keys and indexes it stands at
 */
export function schemasIn(
  schema: z.core.$ZodType,
  below: Part[] = [],
  seen = new Set<z.core.$ZodType>(),
): { below: Part[]; schema: z.core.$ZodType }[] {
  if (seen.has(schema)) return [];
  seen.add(schema);
  const inner =
    schema instanceof z.ZodLazy
      ? [schema.unwrap()]
      : schema instanceof z.ZodPipe
        ? [schema.in, schema.out]
        : [innerOf(schema)].filter(layer => layer !== undefined);
  return [
    { below, schema },
    ...inner.flatMap(layer => schemasIn(layer, below, seen)),
    ...partsOf(schema).flatMap(([part, child]) =>
      schemasIn(child, part === undefined ? below : [...below, part], seen),
    ),
  ];
}

// Each schema a schema holds, by the key or index it stands at; `*` for any key or item, and no
// part for an option of a union or a side of an intersection, which stand at the same place.
function partsOf(schema: z.core.$ZodType): [Part | undefined, z.core.$ZodType][] {
  if (schema instanceof z.ZodObject) {
    const { catchall } = schema._zod.def;
    const own: [Part, z.core.$ZodType][] = Object.entries(schema.shape);
    return catchall === undefined ? own : [...own, ['*', catchall]];
  }
  if (schema instanceof z.ZodArray) return [['*', schema.element]];
  if (schema instanceof z.ZodTuple) {
    const { items, rest } = schema._zod.def;
    const placed: [Part, z.core.$ZodType][] = items.map((item, i) => [i, item]);
    return rest === null || rest === undefined ? placed : [...placed, ['*', rest]];
  }
  if (schema instanceof z.ZodRecord) return [['*', schema.valueType]];
  if (schema instanceof z.ZodUnion) return schema.options.map(option => [undefined, option]);
  if (schema instanceof z.ZodIntersection) {
    return [
      [undefined, schema._zod.def.left],
      [undefined, schema._zod.def.right],
    ];
  }
  return [];
}

// Zod merges what both sides keep, so a key is dropped only when both drop it, or a key above it.
function droppedByBoth(both: z.ZodIntersection, value: unknown, below: Part[]): Failure[] {
  const byLeft = unknownKeysIn(both._zod.def.left, value, below);
  const byRight = unknownKeysIn(both._zod.def.right, value, below);
  const covered = (by: Failure[], failure: Failure) =>
    by.some(({ below: place }) => place.every((part, i) => part === failure.below[i]));
  const onlyRight = byRight.filter(failure => byLeft.some(f => samePlace(f, failure)) === false);
  return [
    ...byLeft.filter(failure => covered(byRight, failure)),
    ...onlyRight.filter(failure => covered(byLeft, failure)),
  ];
}

const samePlace = (one: Failure, other: Failure) =>
  one.below.length === other.below.length && one.below.every((part, i) => part === other.below[i]);

const isOneLine = (schema: z.core.$ZodType) =>
  schema instanceof z.ZodString && (schema._zod.def.checks ?? []).includes(MULTILINE) === false;

const unknownKey = (below: Part[]) => ({
  below,
  message: `the input has no field ${below[below.length - 1]}`,
});

// The layers a value passes, outermost first: each wrapper, the option of a union it takes, and
// the schema after a preprocess, with the value the preprocess makes.
function layersAt(schema: z.core.$ZodType, value: unknown): Held[] {
  const inner = innerAt(schema, value);
  return inner === undefined
    ? [{ schema, value }]
    : [{ schema, value }, ...layersAt(inner.schema, inner.value)];
}

function innerAt(schema: z.core.$ZodType, value: unknown): Held | undefined {
  if (schema instanceof z.ZodLazy) return { schema: schema.unwrap(), value };
  if (schema instanceof z.ZodPipe && schema.in instanceof z.ZodTransform) {
    const made = z.safeParse(schema.in, value);
    return { schema: schema.out, value: made.success ? made.data : value };
  }
  if (schema instanceof z.ZodUnion) {
    const option = optionOf(schema, value);
    return option === undefined ? undefined : { schema: option, value };
  }
  const inner = innerOf(schema);
  return inner === undefined ? undefined : { schema: inner, value };
}

// A value that fails every option still names its option by the key of a discriminated union.
function optionOf(union: z.ZodUnion, value: unknown) {
  const options: readonly z.core.$ZodType[] = union.options;
  if (union instanceof z.ZodDiscriminatedUnion === false) {
    return options.find(option => z.safeParse(option, value).success);
  }
  const key = union._zod.def.discriminator;
  if (isRecord(value) === false) return undefined;
  return options.find(option => {
    const base = baseOf(option);
    const field = base instanceof z.ZodObject ? base.shape[key] : undefined;
    return field !== undefined && z.safeParse(field, value[key]).success;
  });
}

// An object's own field, else its catchall: never for a strict object, undefined for one that
// drops the key.
function childOf(schema: z.core.$ZodType, part: Part): z.core.$ZodType | undefined {
  if (schema instanceof z.ZodObject) {
    const own = typeof part === 'string' && Object.hasOwn(schema.shape, part);
    return own ? schema.shape[part] : schema._zod.def.catchall;
  }
  if (schema instanceof z.ZodArray) return schema.element;
  if (schema instanceof z.ZodTuple) {
    const items: readonly z.core.$ZodType[] = schema._zod.def.items;
    return typeof part === 'number'
      ? (items[part] ?? schema._zod.def.rest ?? undefined)
      : undefined;
  }
  if (schema instanceof z.ZodRecord) return schema.valueType;
  return undefined;
}

const valueIn = (value: unknown, part: Part) =>
  Array.isArray(value) || isRecord(value) ? Reflect.get(value, part) : undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Array.isArray(value) === false;
