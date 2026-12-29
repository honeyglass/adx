import { z } from 'zod';
import type { Obj } from './command.schema.ts';
import { declaration } from './issues.ts';
import { refusedWith } from './refused.ts';
import { isRecord } from './types.ts';
import {
  KNOWN_SCHEMA_KINDS,
  LAYOUT_CHARACTERS,
  NOT_ONE_LINE,
  SCHEMA_PARTS_LIMIT,
  UNKNOWN_STATE,
} from './limits.ts';

type Part = string | number;

type Held = { schema: z.core.$ZodType; value: unknown };

export type Failure = { below: Part[]; message: string };

export function safeParse<AnySchema extends z.core.$ZodType>(schema: AnySchema, value: unknown) {
  return z.safeParse(schema, value);
}

export function layersOf(schema: z.core.$ZodType): z.core.$ZodType[] {
  const inner = innerOf(schema);
  return inner === undefined ? [schema] : [schema, ...layersOf(inner)];
}

export const baseOf = (schema: z.core.$ZodType): z.core.$ZodType => {
  const inner = innerOf(schema);
  return inner === undefined ? schema : baseOf(inner);
};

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

export function failuresOf(issue: z.core.$ZodIssue): Failure[] {
  return nearestIssues(issue).flatMap(nearest => {
    const below = nearest.path.filter(part => typeof part !== 'symbol');
    if (nearest.code !== 'unrecognized_keys') return [{ below, message: nearest.message }];
    return nearest.keys.map(key => unknownKey([...below, key]));
  });
}

export function checkedBy(
  schema: z.core.$ZodType,
  value: unknown,
  property: string,
): { data: unknown; failures: Failure[] } {
  const parsed = z.safeParse(schema, value);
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

export function nearestIssues(issue: z.core.$ZodIssue): z.core.$ZodIssue[] {
  if (issue.code !== 'invalid_union' || issue.errors.length === 0) return [issue];
  const nearest = issue.errors.reduce((best, entry) => (entry.length < best.length ? entry : best));
  return nearest.flatMap(inner =>
    nearestIssues({ ...inner, path: [...issue.path, ...inner.path] }),
  );
}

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

export function keysOf(schema: z.core.$ZodType) {
  const base = baseOf(schema);
  return base instanceof z.ZodObject ? Object.keys(base.shape) : [];
}

function entriesOf(schema: z.core.$ZodType, value: unknown): [Part, unknown][] {
  const listed = schema instanceof z.ZodArray || schema instanceof z.ZodTuple;
  if (listed && Array.isArray(value)) return value.map((item, index) => [index, item]);
  const keyed = schema instanceof z.ZodObject || schema instanceof z.ZodRecord;
  return keyed && isRecord(value) ? Object.entries(value) : [];
}

export const MULTILINE = z.refine<string>(
  (text: string) => /\p{Cc}/u.test(text.replace(LAYOUT_CHARACTERS, '')) === false,
  { error: 'the text holds a control character other than a line break or a tab' },
);

export const ID = z.regex(/^[A-Za-z0-9_-]+$/, {
  error: 'an id holds letters, digits, - and _ only',
});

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

export const isObject = (schema: z.core.$ZodType): schema is Obj => schema instanceof z.ZodObject;

export function takesOtherKeys(schema: Obj) {
  const { catchall } = schema._zod.def;
  return catchall !== undefined && catchall instanceof z.ZodNever === false;
}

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

function baseAt(schema: z.core.$ZodType, value: unknown, below: readonly Part[]): Held {
  const base = layersAt(schema, value).at(-1) ?? { schema, value };
  const kind = base.schema._zod.def.type;
  if (KNOWN_SCHEMA_KINDS.has(kind)) return base;
  const at = below.length === 0 ? 'the value' : below.join('.');
  const message = `the schema at ${at} is a ${kind}, which adx cannot check for unknown keys and line breaks`;
  throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
}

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

export function schemasIn(
  schema: z.core.$ZodType,
  below: Part[] = [],
  seen = new Set<z.core.$ZodType>(),
): { below: Part[]; schema: z.core.$ZodType }[] {
  if (seen.has(schema)) return [];
  seen.add(schema);
  return [
    { below, schema },
    ...stepsBelow(schema).flatMap(([part, child]) =>
      schemasIn(child, part === undefined ? below : [...below, part], seen),
    ),
  ];
}

function stepsBelow(schema: z.core.$ZodType): [Part | undefined, z.core.$ZodType][] {
  const inner =
    schema instanceof z.ZodLazy
      ? [schema.unwrap()]
      : schema instanceof z.ZodPipe
        ? [schema.in, schema.out]
        : [innerOf(schema)].filter(layer => layer !== undefined);
  return [
    ...inner.map((layer): [undefined, z.core.$ZodType] => [undefined, layer]),
    ...partsOf(schema),
  ];
}

export function otherVersionIssue(
  about: string,
  schema: z.core.$ZodType,
  property: string | undefined,
) {
  const first = firstRefusedIn(schema);
  if (first === undefined) return undefined;
  const verb = property === undefined ? 'takes' : 'answers';
  if (first === 'too many parts') {
    const as = property === undefined ? '' : ` as its ${property}`;
    return declaration.issue(
      `${about} ${verb} a schema with more than ${SCHEMA_PARTS_LIMIT} parts${as}, and adx reads a schema to its end before it takes it: build a schema that names itself once, and let z.lazy() or a getter answer that one`,
    );
  }
  const { below, version } = first;
  const of = property === undefined ? '' : ` of its ${property}`;
  const at = `${below.join('.') || 'its top'}${of}`;
  const found = version === undefined ? 'that bears no version of Zod' : `of Zod ${version}`;
  return declaration.issue(
    `${about} ${verb} a schema ${found} at ${at}, and adx takes a schema of its own z alone: import { z } from '@honeyglass/adx/zod'`,
  );
}

type Place = { part: Part; above: Place } | undefined;

// The map is the list of what is still to read too: a loop over it meets what is added meanwhile.
// So a schema costs no frame of the stack for its depth, and each of its parts is read once.
function firstRefusedIn(
  schema: z.core.$ZodType,
): { below: Part[]; version: string | undefined } | 'too many parts' | undefined {
  const parts = new Map<z.core.$ZodType, { place: Place; isNamed: boolean }>();
  const add = (part: z.core.$ZodType, place: Place, isNamed: boolean) => {
    if (parts.has(part) === false) parts.set(part, { place, isNamed });
  };
  add(schema, undefined, true);
  let read = 0;
  for (const [part, { place, isNamed }] of parts) {
    if (read === SCHEMA_PARTS_LIMIT) return 'too many parts';
    read += 1;
    const version = versionOf(part);
    if (version !== OWN_VERSION) return { below: partsTo(place), version };
    for (const [name, child] of stepsBelow(part)) {
      const isStep = isNamed && name !== undefined;
      add(child, isStep ? { part: name, above: place } : place, isNamed);
    }
    for (const child of heldIn(part)) add(child, place, false);
  }
  return undefined;
}

function partsTo(place: Place): Part[] {
  const parts: Part[] = [];
  for (let at = place; at !== undefined; at = at.above) parts.unshift(at.part);
  return parts;
}

// What stepsBelow leaves out, by the kind a definition names: Zod Mini shares the kinds of Zod and
// not its classes. Of the accessors only the shape and the catchall of an object are read, since
// the one of z.default() calls the author's function. The answer Zod keeps of a z.lazy() is none of
// its parts.
function heldIn(schema: z.core.$ZodType): z.core.$ZodType[] {
  if (isKind(schema, 'lazy')) {
    const { checks, getter } = schema._zod.def;
    return [...(schema instanceof z.ZodLazy ? [] : [getter()]), ...schemasOf({ checks })];
  }
  if (isKind(schema, 'object')) {
    const { shape, catchall } = schema._zod.def;
    return [...Object.values(shape), ...schemasOf({ catchall }), ...schemasOf(schema._zod.def)];
  }
  return schemasOf(schema._zod.def);
}

type Kinds = { lazy: z.core.$ZodLazy; object: z.core.$ZodObject };

const isKind = <Kind extends keyof Kinds>(
  schema: z.core.$ZodType,
  kind: Kind,
): schema is Kinds[Kind] => schema._zod.def.type === kind;

function schemasOf(definition: object): z.core.$ZodType[] {
  const values = Object.values(Object.getOwnPropertyDescriptors(definition));
  return values
    .flatMap(({ value }): unknown[] => (isHolder(value) ? Object.values(value) : [value]))
    .flatMap(value => {
      if (isSchema(value)) return [value];
      return value instanceof z.core.$ZodCheck ? schemasOf(value._zod.def) : [];
    });
}

const isHolder = (value: unknown): value is object =>
  (Array.isArray(value) || isRecord(value)) &&
  isSchema(value) === false &&
  value instanceof z.core.$ZodCheck === false;

const isSchema = (value: unknown): value is z.core.$ZodType =>
  value instanceof z.core.$ZodType || (isRecord(value) && 'safeParse' in value);

function versionOf(schema: z.core.$ZodType) {
  const stamp = valueIn(valueIn(schema, '_zod'), 'version');
  const numbers = ['major', 'minor', 'patch'].map(part => valueIn(stamp, part));
  return numbers.every(number => typeof number === 'number') ? numbers.join('.') : undefined;
}

function partsOf(schema: z.core.$ZodType): [Part | undefined, z.core.$ZodType][] {
  if (isObject(schema)) {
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

function optionOf(union: z.ZodUnion, value: unknown) {
  const options: readonly z.core.$ZodType[] = union.options;
  if (union instanceof z.ZodDiscriminatedUnion === false) {
    return options.find(option => z.safeParse(option, value).success);
  }
  const key = union._zod.def.discriminator;
  if (isRecord(value) === false) return undefined;
  return options.find(option => {
    const base = baseOf(option);
    const field = isObject(base) ? base.shape[key] : undefined;
    return field !== undefined && z.safeParse(field, value[key]).success;
  });
}

function childOf(schema: z.core.$ZodType, part: Part): z.core.$ZodType | undefined {
  if (isObject(schema)) {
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

const valueIn = (value: unknown, part: Part): unknown =>
  Array.isArray(value) || isRecord(value) ? Reflect.get(value, part) : undefined;

const OWN_VERSION = versionOf(z.never());
