import { z as zTest } from 'zod-test-only';
import * as mini from 'zod/mini';
import { z } from '@honeyglass/adx/zod';
import { check, effect, global, list, read, step, stored, tool } from '@honeyglass/adx';
import type { Act, File, Remote, Request } from '@honeyglass/adx';

type Params = { act: Act; api: Remote<false>; file: File; request: Request };

const people = stored('people', 2, z.object({ id: z.string() }));

export function own({ act, api, file, request }: Params) {
  read({
    description: 'x',
    input: z.object({ name: z.string() }),
    example: { name: 'Ada' },
    output: z.object({}),
    run: () => ({}),
  });
  list({
    description: 'x',
    input: z.object({ name: z.string() }),
    example: { name: 'Ada' },
    item: z.object({ id: z.string() }),
    key: 'id',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  effect({
    description: 'x',
    input: z.object({ name: z.string() }),
    example: { name: 'Ada' },
    plan: { output: z.object({}), run: () => ({}) },
  });
  global({
    input: z.object({ name: z.string() }),
    example: { name: 'Ada' },
  });
  read({
    description: 'x',
    output: z.object({ name: z.string() }),
    run: () => ({ name: 'Ada' }),
  });
  effect({
    description: 'x',
    plan: {
      output: z.object({ name: z.string() }),
      run: () => ({ name: 'Ada' }),
    },
  });
  effect({
    description: 'x',
    plan: { output: z.object({}), run: () => ({}) },
    apply: {
      output: z.object({ name: z.string() }),
      run: () => ({ name: 'Ada' }),
      verify: () => step('look at it'),
    },
  });
  list({
    description: 'x',
    item: z.object({ name: z.string() }),
    key: 'name',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  tool({
    name: 't',
    version: '1',
    description: 'x',
    commands: {},
    schemas: { person: z.object({ name: z.string() }) },
  });
  stored('people', 1, z.object({ name: z.string() }));
  people.migrate(1, z.object({ name: z.string() }), () => ({ id: 'a' }));
  check(z.object({ name: z.string() }), null, ['name']);
  check(z.string(), null, ['name'], { as: z.object({ name: z.string() }) });
  void api.get(['people'], z.object({ name: z.string() }));
  void act.send('greets', request, z.object({ name: z.string() }));
  void file.json(64, z.object({ name: z.string() }));
}

export function whole({ act, api, file, request }: Params) {
  read({
    description: 'x',
    // @ts-expect-error input of read: a schema of another copy
    input: zTest.object({ name: zTest.string() }),
    example: { name: 'Ada' },
    output: z.object({}),
    run: () => ({}),
  });
  list({
    description: 'x',
    // @ts-expect-error input of list: a schema of another copy
    input: zTest.object({ name: zTest.string() }),
    example: { name: 'Ada' },
    item: z.object({ id: z.string() }),
    key: 'id',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  effect({
    description: 'x',
    // @ts-expect-error input of effect: a schema of another copy
    input: zTest.object({ name: zTest.string() }),
    example: { name: 'Ada' },
    plan: { output: z.object({}), run: () => ({}) },
  });
  global({
    // @ts-expect-error input of global: a schema of another copy
    input: zTest.object({ name: zTest.string() }),
    example: { name: 'Ada' },
  });
  read({
    description: 'x',
    // @ts-expect-error output: a schema of another copy
    output: zTest.object({ name: zTest.string() }),
    run: () => ({ name: 'Ada' }),
  });
  effect({
    description: 'x',
    plan: {
      // @ts-expect-error plan.output: a schema of another copy
      output: zTest.object({ name: zTest.string() }),
      run: () => ({ name: 'Ada' }),
    },
  });
  effect({
    description: 'x',
    plan: { output: z.object({}), run: () => ({}) },
    apply: {
      // @ts-expect-error apply.output: a schema of another copy
      output: zTest.object({ name: zTest.string() }),
      run: () => ({ name: 'Ada' }),
      verify: () => step('look at it'),
    },
  });
  list({
    description: 'x',
    // @ts-expect-error item: a schema of another copy
    item: zTest.object({ name: zTest.string() }),
    // @ts-expect-error key: a refused item has no field to name
    key: 'name',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  tool({
    name: 't',
    version: '1',
    description: 'x',
    commands: {},
    // @ts-expect-error schemas: a schema of another copy
    schemas: { person: zTest.object({ name: zTest.string() }) },
  });
  // @ts-expect-error stored: a schema of another copy
  stored('people', 1, zTest.object({ name: zTest.string() }));
  // @ts-expect-error migrate: a schema of another copy
  people.migrate(1, zTest.object({ name: zTest.string() }), () => ({ id: 'a' }));
  // @ts-expect-error check: a schema of another copy
  check(zTest.object({ name: zTest.string() }), null, ['name']);
  // @ts-expect-error as of check: a schema of another copy
  check(z.string(), null, ['name'], { as: zTest.object({ name: zTest.string() }) });
  // @ts-expect-error get: a schema of another copy
  void api.get(['people'], zTest.object({ name: zTest.string() }));
  // @ts-expect-error send: a schema of another copy
  void act.send('greets', request, zTest.object({ name: zTest.string() }));
  // @ts-expect-error file.json: a schema of another copy
  void file.json(64, zTest.object({ name: zTest.string() }));
}

export function mixed({ act, api, file, request }: Params) {
  read({
    description: 'x',
    // @ts-expect-error input of read: a field of adx in an object of another copy
    input: zTest.object({ name: z.string() }),
    example: { name: 'Ada' },
    output: z.object({}),
    run: () => ({}),
  });
  list({
    description: 'x',
    // @ts-expect-error input of list: a field of adx in an object of another copy
    input: zTest.object({ name: z.string() }),
    example: { name: 'Ada' },
    item: z.object({ id: z.string() }),
    key: 'id',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  effect({
    description: 'x',
    // @ts-expect-error input of effect: a field of adx in an object of another copy
    input: zTest.object({ name: z.string() }),
    example: { name: 'Ada' },
    plan: { output: z.object({}), run: () => ({}) },
  });
  global({
    // @ts-expect-error input of global: a field of adx in an object of another copy
    input: zTest.object({ name: z.string() }),
    example: { name: 'Ada' },
  });
  read({
    description: 'x',
    // @ts-expect-error output: a field of adx in an object of another copy
    output: zTest.object({ name: z.string() }),
    run: () => ({ name: 'Ada' }),
  });
  effect({
    description: 'x',
    plan: {
      // @ts-expect-error plan.output: a field of adx in an object of another copy
      output: zTest.object({ name: z.string() }),
      run: () => ({ name: 'Ada' }),
    },
  });
  effect({
    description: 'x',
    plan: { output: z.object({}), run: () => ({}) },
    apply: {
      // @ts-expect-error apply.output: a field of adx in an object of another copy
      output: zTest.object({ name: z.string() }),
      run: () => ({ name: 'Ada' }),
      verify: () => step('look at it'),
    },
  });
  list({
    description: 'x',
    // @ts-expect-error item: a field of adx in an object of another copy
    item: zTest.object({ name: z.string() }),
    // @ts-expect-error key: a refused item has no field to name
    key: 'name',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  tool({
    name: 't',
    version: '1',
    description: 'x',
    commands: {},
    // @ts-expect-error schemas: a field of adx in an object of another copy
    schemas: { person: zTest.object({ name: z.string() }) },
  });
  // @ts-expect-error stored: a field of adx in an object of another copy
  stored('people', 1, zTest.object({ name: z.string() }));
  // @ts-expect-error migrate: a field of adx in an object of another copy
  people.migrate(1, zTest.object({ name: z.string() }), () => ({ id: 'a' }));
  // @ts-expect-error check: a field of adx in an object of another copy
  check(zTest.object({ name: z.string() }), null, ['name']);
  // @ts-expect-error as of check: a field of adx in an object of another copy
  check(z.string(), null, ['name'], { as: zTest.object({ name: z.string() }) });
  // @ts-expect-error get: a field of adx in an object of another copy
  void api.get(['people'], zTest.object({ name: z.string() }));
  // @ts-expect-error send: a field of adx in an object of another copy
  void act.send('greets', request, zTest.object({ name: z.string() }));
  // @ts-expect-error file.json: a field of adx in an object of another copy
  void file.json(64, zTest.object({ name: z.string() }));
}

export function field({ act, api, file, request }: Params) {
  read({
    description: 'x',
    // @ts-expect-error input of read: a field of another copy
    input: z.object({ name: zTest.string() }),
    example: { name: 'Ada' },
    output: z.object({}),
    run: () => ({}),
  });
  list({
    description: 'x',
    // @ts-expect-error input of list: a field of another copy
    input: z.object({ name: zTest.string() }),
    example: { name: 'Ada' },
    item: z.object({ id: z.string() }),
    key: 'id',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  effect({
    description: 'x',
    // @ts-expect-error input of effect: a field of another copy
    input: z.object({ name: zTest.string() }),
    example: { name: 'Ada' },
    plan: { output: z.object({}), run: () => ({}) },
  });
  global({
    // @ts-expect-error input of global: a field of another copy
    input: z.object({ name: zTest.string() }),
    example: { name: 'Ada' },
  });
  read({
    description: 'x',
    // @ts-expect-error output: a field of another copy
    output: z.object({ name: zTest.string() }),
    run: () => ({ name: 'Ada' }),
  });
  effect({
    description: 'x',
    plan: {
      // @ts-expect-error plan.output: a field of another copy
      output: z.object({ name: zTest.string() }),
      run: () => ({ name: 'Ada' }),
    },
  });
  effect({
    description: 'x',
    plan: { output: z.object({}), run: () => ({}) },
    apply: {
      // @ts-expect-error apply.output: a field of another copy
      output: z.object({ name: zTest.string() }),
      run: () => ({ name: 'Ada' }),
      verify: () => step('look at it'),
    },
  });
  list({
    description: 'x',
    // @ts-expect-error item: a field of another copy
    item: z.object({ name: zTest.string() }),
    // @ts-expect-error key: a refused item has no field to name
    key: 'name',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  // @ts-expect-error stored: a field of another copy
  stored('people', 1, z.object({ name: zTest.string() }));
  // @ts-expect-error migrate: a field of another copy
  people.migrate(1, z.object({ name: zTest.string() }), () => ({ id: 'a' }));
  // @ts-expect-error check: a field of another copy
  check(z.object({ name: zTest.string() }), null, ['name']);
  // @ts-expect-error get: a field of another copy
  void api.get(['people'], z.object({ name: zTest.string() }));
  // @ts-expect-error send: a field of another copy
  void act.send('greets', request, z.object({ name: zTest.string() }));
  // @ts-expect-error file.json: a field of another copy
  void file.json(64, z.object({ name: zTest.string() }));
}

export function below({ act, api, file, request }: Params) {
  read({
    description: 'x',
    // @ts-expect-error input of read: a field of another copy below
    input: z.object({ person: z.object({ name: zTest.string() }) }),
    example: { person: { name: 'Ada' } },
    output: z.object({}),
    run: () => ({}),
  });
  list({
    description: 'x',
    // @ts-expect-error input of list: a field of another copy below
    input: z.object({ person: z.object({ name: zTest.string() }) }),
    example: { person: { name: 'Ada' } },
    item: z.object({ id: z.string() }),
    key: 'id',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  effect({
    description: 'x',
    // @ts-expect-error input of effect: a field of another copy below
    input: z.object({ person: z.object({ name: zTest.string() }) }),
    example: { person: { name: 'Ada' } },
    plan: { output: z.object({}), run: () => ({}) },
  });
  global({
    // @ts-expect-error input of global: a field of another copy below
    input: z.object({ person: z.object({ name: zTest.string() }) }),
    example: { person: { name: 'Ada' } },
  });
  read({
    description: 'x',
    // @ts-expect-error output: a field of another copy below
    output: z.object({ person: z.object({ name: zTest.string() }) }),
    run: () => ({ person: { name: 'Ada' } }),
  });
  effect({
    description: 'x',
    plan: {
      // @ts-expect-error plan.output: a field of another copy below
      output: z.object({ person: z.object({ name: zTest.string() }) }),
      run: () => ({ person: { name: 'Ada' } }),
    },
  });
  effect({
    description: 'x',
    plan: { output: z.object({}), run: () => ({}) },
    apply: {
      // @ts-expect-error apply.output: a field of another copy below
      output: z.object({ person: z.object({ name: zTest.string() }) }),
      run: () => ({ person: { name: 'Ada' } }),
      verify: () => step('look at it'),
    },
  });
  list({
    description: 'x',
    // @ts-expect-error item: a field of another copy below
    item: z.object({ person: z.object({ name: zTest.string() }) }),
    key: 'person',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  // @ts-expect-error stored: a field of another copy below
  stored('people', 1, z.object({ person: z.object({ name: zTest.string() }) }));
  // @ts-expect-error migrate: a field of another copy below
  people.migrate(1, z.object({ person: z.object({ name: zTest.string() }) }), () => ({ id: 'a' }));
  // @ts-expect-error check: a field of another copy below
  check(z.object({ person: z.object({ name: zTest.string() }) }), null, ['name']);
  // @ts-expect-error get: a field of another copy below
  void api.get(['people'], z.object({ person: z.object({ name: zTest.string() }) }));
  // @ts-expect-error send: a field of another copy below
  void act.send('greets', request, z.object({ person: z.object({ name: zTest.string() }) }));
  // @ts-expect-error file.json: a field of another copy below
  void file.json(64, z.object({ person: z.object({ name: zTest.string() }) }));
}

effect({
  description: 'x',
  plan: { output: z.object({}), run: () => ({}) },
  apply: {
    // @ts-expect-error apply.output: a field of another copy that is an object
    output: z.object({ person: zTest.object({ name: zTest.string() }) }),
    run: () => ({ person: { name: 'Ada' } }),
    verify: () => step('look at it'),
  },
});

export function wrapped({ api }: Params) {
  // @ts-expect-error z.array: a schema of another copy
  void api.get(['people'], z.array(zTest.string()));
  // @ts-expect-error z.optional: a schema of another copy
  void api.get(['people'], z.optional(zTest.string()));
}

// Two limits of the types: they ask the fields of an object, not what an array holds, and schemas
// and as take no type parameter to ask.
export function passed({ api }: Params) {
  void api.get(['people'], z.array(z.object({ name: zTest.string() })));
  check(z.string(), null, ['name'], { as: z.object({ name: zTest.string() }) });
  tool({
    name: 't',
    version: '1',
    description: 'x',
    commands: {},
    schemas: { person: z.object({ name: zTest.string() }) },
  });
}

read({
  description: 'x',
  // @ts-expect-error input of read: a schema of Zod Mini
  input: mini.object({ name: mini.string() }),
  example: { name: 'Ada' },
  // @ts-expect-error output: a schema of Zod Mini
  output: mini.object({ name: mini.string() }),
  run: () => ({ name: 'Ada' }),
});

const Settings = zTest.object({ greeting: zTest.string() });
export const greet = read({
  description: 'x',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `${Settings.parse({ greeting: 'Hello' }).greeting} ${name}` }),
});
