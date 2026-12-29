import * as mini from 'zod/mini';
import { z as zTest } from 'zod-test-only';
import { z as z3 } from 'zod-test-only/v3';
import { z } from '@honeyglass/adx/zod';

export type Person = z.ZodObject<{ name: z.ZodString }>;
type Version = { major: unknown; minor: unknown; patch: unknown };

// The types refuse these schemas: a cast hands them in, as the JavaScript of an author would.
export const past = (schema: unknown) => schema as Person;

function stamped<AnySchema extends z.ZodType>(schema: AnySchema, version: Version) {
  Object.assign(schema._zod, { version });
  return schema;
}

const NEXT: Version = { major: 4, minor: 7, patch: 0 };
const FIRST: Version = { major: 4, minor: 0, patch: 0 };
const NO_NUMBERS: Version = { major: 4, minor: 'x', patch: undefined };

export const unstamped = () => ({ shape: { name: {} }, safeParse: () => ({}) });

const other = () => past(zTest.string());

const Pair = zTest.object({ a: zTest.string(), b: zTest.string() });

const OWN_ALONE = "adx takes a schema of its own z alone: import { z } from '@honeyglass/adx/zod'";

const STAMPS: { what: string; schema: () => unknown; found: string }[] = [
  {
    what: 'a schema of Zod 4.6.5',
    schema: () => zTest.object({ name: zTest.string() }),
    found: 'a schema of Zod 4.6.5 at its top',
  },
  {
    what: 'a field of Zod 4.6.5',
    schema: () => z.object({ name: other() }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a schema stamped 4.7.0 with fields of adx',
    schema: () => stamped(z.object({ name: z.string() }), NEXT),
    found: 'a schema of Zod 4.7.0 at its top',
  },
  {
    what: 'a field stamped 4.7.0',
    schema: () => z.object({ name: stamped(z.string(), NEXT) }),
    found: 'a schema of Zod 4.7.0 at name',
  },
  {
    what: 'a schema stamped 4.0.0 without a field',
    schema: () => stamped(z.object({}), FIRST),
    found: 'a schema of Zod 4.0.0 at its top',
  },
  {
    what: 'a field stamped 4.0.0',
    schema: () => z.object({ name: stamped(z.string(), FIRST) }),
    found: 'a schema of Zod 4.0.0 at name',
  },
  {
    what: 'an item of Zod 4.6.5 below an array',
    schema: () => z.object({ name: z.array(other()) }),
    found: 'a schema of Zod 4.6.5 at name.*',
  },
  {
    what: 'a schema of Zod 4.6.5 below .optional()',
    schema: () => z.object({ name: z.optional(other()) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a schema of Zod 4.6.5 below a record and a union',
    schema: () => z.object({ name: z.record(z.string(), z.union([z.number(), other()])) }),
    found: 'a schema of Zod 4.6.5 at name.*',
  },
  {
    what: 'the key of a record of Zod 4.6.5',
    schema: () =>
      z.object({ name: z.record(zTest.string() as unknown as z.ZodString, z.number()) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a schema of Zod 4.6.5 below z.exactOptional()',
    schema: () => z.object({ name: z.exactOptional(other()) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a field of Zod 4.6.5 below a set',
    schema: () => z.object({ name: z.set(z.object({ word: other() })) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a value of Zod 4.6.5 below a map',
    schema: () => z.object({ name: z.map(z.string(), other()) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a set without a version of Zod in its items',
    schema: () => z.object({ name: z.set(past(z3.string())) }),
    found: 'a schema that bears no version of Zod at name',
  },
  {
    what: 'a schema of Zod 4.6.5 in a check of a property',
    schema: () => z.object({ name: z.unknown().check(z.property('length', other())) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a schema with three parts of Zod 4.6.5',
    schema: () => z.object({ id: z.string(), name: past(Pair) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a field of Zod 4.6.5 before a schema without an end',
    schema: () => z.object({ name: other(), kids: byItself() }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a schema without an end before a field of Zod 4.6.5',
    schema: () => z.object({ kids: byItself(), name: other() }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a field of Zod 4.6.5 below an object of zod/mini',
    schema: () => z.object({ name: mini.object({ word: other() }) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a catchall of Zod 4.6.5 that a merge of zod/mini took over',
    schema: () =>
      z.object({ name: mini.merge(mini.object({}), mini.catchall(mini.object({}), other())) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a field of Zod 4.6.5 below a lazy of zod/mini',
    schema: () => z.object({ name: mini.lazy(() => z.object({ word: other() })) }),
    found: 'a schema of Zod 4.6.5 at name',
  },
  {
    what: 'a schema without a stamp',
    schema: unstamped,
    found: 'a schema that bears no version of Zod at its top',
  },
  {
    what: 'a field without a stamp',
    schema: () => z.object({ name: past(unstamped()) }),
    found: 'a schema that bears no version of Zod at name',
  },
  {
    what: 'a schema of the version 3 API',
    schema: () => z3.object({ name: z3.string() }),
    found: 'a schema that bears no version of Zod at its top',
  },
  {
    what: 'a field whose stamp is no three numbers',
    schema: () => z.object({ name: stamped(z.string(), NO_NUMBERS) }),
    found: 'a schema that bears no version of Zod at name',
  },
];

const byItself = (): z.ZodType => z.object({ name: z.string(), kids: z.array(z.lazy(byItself)) });

const byCall = (): z.ZodType =>
  z.object({ name: z.string(), kids: z.array(z.lazy(() => byCall())) });

const byGetter = (): z.ZodType =>
  z.object({
    name: z.string(),
    get kids() {
      return z.array(byGetter());
    },
  });

function byClosure(): z.ZodType {
  let kept: z.ZodType | undefined;
  return z.lazy(() => (kept ??= z.object({ name: z.string(), kids: z.array(byClosure()) })));
}

const byTwo = (): z.ZodType =>
  z.object({ name: z.string(), kids: z.array(z.lazy(byTwo)), pets: z.array(z.lazy(byTwo)) });

function wrapped(inner: z.ZodType, wrappers: number) {
  let schema = inner;
  for (let left = wrappers; left > 0; left -= 1) {
    const below = schema;
    schema = left % 2 === 0 ? z.lazy(() => below) : z.optional(below);
  }
  return schema;
}

// Five parts beside the options that match nothing: the object, name, kids, its union, its unknown.
const holding = (parts: number) =>
  z.object({
    name: z.string(),
    kids: z.optional(z.union([z.unknown(), ...Array.from({ length: parts - 5 }, () => z.never())])),
  });

const TOO_MANY = [
  { what: 'a schema whose z.lazy() calls the function that builds it', schema: byItself },
  { what: 'a schema whose z.lazy() answers a schema built anew', schema: byCall },
  { what: 'a schema whose getter answers a schema built anew', schema: byGetter },
  {
    what: 'a schema whose z.lazy() keeps a schema that holds the next one',
    schema: () => z.object({ name: z.string(), kids: byClosure() }),
  },
  { what: 'a schema with two fields built anew', schema: byTwo },
  { what: 'a schema of 10001 parts', schema: () => holding(10_001) },
];

export const REFUSED = [
  ...STAMPS.map(({ what, schema, found }) => ({
    what,
    schema,
    said: (of: string) => `${found}${of}, and ${OWN_ALONE}`,
  })),
  ...TOO_MANY.map(({ what, schema }) => ({
    what,
    schema,
    said: (of: string) =>
      `a schema with more than 10000 parts${of.replace('of', 'as')}, and adx reads a schema to its end before it takes it: build a schema that names itself once, and let z.lazy() or a getter answer that one`,
  })),
];

const ByLazy: z.ZodType = z.object({
  name: z.string(),
  kids: z.array(z.lazy(() => ByLazy)).optional(),
});

const ByGetter = z.object({
  name: z.string(),
  get kids(): z.ZodType {
    return z.array(ByGetter).optional();
  },
});

const Kids: z.ZodType = z.lazy(() =>
  z.array(z.object({ name: z.string(), kids: Kids.optional() })),
);

const Ring: z.ZodType[] = Array.from({ length: 400 }, (_, i) =>
  z.object({
    name: z.string(),
    kids: z.array(z.lazy(() => Ring[(i + 1) % 400] ?? z.never())).optional(),
  }),
);

const Lists: [string, z.ZodType][] = Array.from({ length: 65 }, (_, i) => [
  `type${i}`,
  z.array(z.lazy(() => All[i] ?? z.never())).optional(),
]);
const All: z.ZodType[] = Lists.map((_, i) =>
  z.object({
    name: z.string(),
    kids: z.unknown().optional(),
    ...Object.fromEntries(Lists.filter((_, j) => j !== i)),
  }),
);

const Far = wrapped(z.string(), 199);

export const TAKEN = [
  { what: 'z.lazy() answers the schema itself', schema: ByLazy },
  { what: 'a getter of the shape answers the schema itself', schema: ByGetter },
  {
    what: 'the function of a z.lazy() names that z.lazy()',
    schema: z.object({ name: z.string(), kids: Kids.optional() }),
  },
  { what: '400 schemas name one another in a ring by z.lazy()', schema: Ring[0] },
  { what: '65 schemas each name all the others by z.lazy()', schema: All[0] },
  {
    what: 'the schema is 300 parts deep',
    schema: z.object({ name: z.string(), kids: wrapped(z.unknown(), 299) }),
  },
  {
    what: 'a deep part is named directly and then below 100 wrappers',
    schema: z.object({
      name: z.string(),
      kids: z.unknown().optional(),
      a: Far,
      b: wrapped(Far, 99),
    }),
  },
  {
    what: 'a deep part is named below 100 wrappers and then directly',
    schema: z.object({
      name: z.string(),
      kids: z.unknown().optional(),
      a: wrapped(Far, 99),
      b: Far,
    }),
  },
  { what: 'the schema has 10000 parts', schema: holding(10_000) },
];

// The value ends above the chain: Zod itself parses one frame deeper for each part it meets.
export const DEEP = z.object({
  name: z.string(),
  kids: z.array(z.object({ name: z.string(), kids: z.array(wrapped(z.unknown(), 9_000)) })),
});

export const TREE = { name: 'Ada', kids: [{ name: 'Bob', kids: [] }] };
