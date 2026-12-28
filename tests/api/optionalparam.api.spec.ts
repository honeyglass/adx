import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { messageIdsOf } from '../utils/forms.ts';

const JOB = 'list/job.ts';
const CASE = 'list/case.ts';
const MADE = 'list/made.ts';
const OPEN = 'kit/case.ts';
const USE = 'cli/use.ts';

const loose = 'export function loose(first: string) { return first; }';
const shown = 'export function shown(text: string) { return text; }';
const strict = 'export function strict(first: string, second: string) { return first + second; }';
const job = (...lines: string[]) => [...lines, loose, shown].join('\n');
const handed = 'export const handed = (first: string) => first;';
const types =
  'export type Handed = { read(first: string): string };\nexport type Shape = { shape: string };';

const bagOf = (parameters: string) =>
  `export function strict(first: string, ${parameters}) { return first + JSON.stringify(parts); }`;

type Case = { name: string; file: string; code: string; refused?: string[] };

const CASES: Case[] = [
  {
    name: 'a parameter with ?',
    file: JOB,
    code: [
      strict,
      "export function loose(first: string, second?: string) { return first + (second ?? ''); }",
      shown,
    ].join('\n'),
    refused: ['optional'],
  },
  {
    name: 'a parameter with a default',
    file: JOB,
    code: job("export function strict(first: string, second = 'x') { return first + second; }"),
    refused: ['optional'],
  },
  {
    name: 'an arrow function',
    file: CASE,
    code: `export const handed = (first: string, second?: string) => first + (second ?? '');\n${types}`,
    refused: ['optional'],
  },
  {
    name: 'a function member of a type',
    file: CASE,
    code: `${handed}\nexport type Handed = { read(first: string, second?: string): string };\nexport type Shape = { shape: string };`,
    refused: ['optional'],
  },
  {
    name: 'a key of a parameter that may be left out',
    file: JOB,
    code: job(
      "export function strict(first: string, parts: { second?: string }) { return first + (parts.second ?? ''); }",
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key behind Partial',
    file: JOB,
    code: job(
      "export function strict(first: string, parts: Partial<{ second: string }>) { return first + (parts.second ?? ''); }",
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a call inside adx that leaves out a parameter of a public function',
    file: USE,
    code: "import { open } from '../kit/index.ts';\nexport const a = open('a');",
    refused: ['omitted'],
  },
  { name: 'every parameter is taken', file: JOB, code: job(strict) },
  {
    name: 'a function the door does not hand out',
    file: JOB,
    code: job(
      strict,
      "export function hidden(first: string, second = 'x') { return first + second; }",
    ),
  },
  {
    name: 'a function a public door hands out',
    file: OPEN,
    code: "export function open(first: string, second?: string) { return first + (second ?? ''); }",
  },
  {
    name: 'a public function re-exported through an internal door',
    file: JOB,
    code: [
      strict,
      loose,
      'export function shown(text: string, width?: number) { return text.padEnd(width ?? 0); }',
    ].join('\n'),
  },
  {
    name: 'a rest parameter',
    file: CASE,
    code: `export const handed = (first: string, ...more: string[]) => first + more.join('');\n${types}`,
  },
  {
    name: 'a parameter whose type takes undefined',
    file: CASE,
    code: `export const handed = (first: string | undefined) => first ?? '';\n${types}`,
  },
  {
    name: 'a call inside adx that passes every parameter of a public function',
    file: USE,
    code: "import { open } from '../kit/index.ts';\nexport const a = open('a', 'b');",
  },
  {
    name: 'a key whose type takes undefined',
    file: JOB,
    code: job(
      "export function strict(first: string, parts: { second: string | undefined }) { return first + (parts.second ?? ''); }",
    ),
  },
  {
    name: 'a key of a type of a library',
    file: JOB,
    code: job(
      'export function strict(first: string, parts: PropertyDescriptor) { return first + String(parts.value); }',
    ),
  },
  {
    name: 'a call that gives every key',
    file: USE,
    code: "import { bagged } from '../list/index.ts';\nexport const a = bagged('a', { second: undefined });",
  },
  {
    name: 'a limit: a bag built before the call',
    file: USE,
    code: "import { bagged } from '../list/index.ts';\nconst parts = {};\nexport const a = bagged('a', parts);",
  },
  {
    name: 'a call that leaves out a parameter of a library',
    file: USE,
    code: "export const a = 'abc'.padEnd(5);\nexport const b = JSON.stringify({});",
  },
  {
    name: 'a method of an exported class',
    file: MADE,
    code: "export class Made { read(first: string, second?: string) { return first + (second ?? ''); } }",
    refused: ['optional'],
  },
  {
    name: 'a constructor of an exported class',
    file: MADE,
    code: "export class Made { readonly first: string; constructor(first: string, second?: string) { this.first = first + (second ?? ''); } read(first: string) { return first; } }",
    refused: ['optional'],
  },
  {
    name: 'a function-typed property of an exported type',
    file: CASE,
    code: `${handed}\nexport type Handed = { read: (first: string, second?: string) => string };\nexport type Shape = { shape: string };`,
    refused: ['optional'],
  },
  {
    name: 'a call signature of an exported type',
    file: CASE,
    code: `${handed}\nexport type Handed = { (first: string, second?: string): string };\nexport type Shape = { shape: string };`,
    refused: ['optional'],
  },
  {
    name: 'a construct signature of an exported type',
    file: CASE,
    code: `${handed}\nexport type Handed = { read(first: string): string };\nexport type Shape = { new (first: string, second?: string): object };`,
    refused: ['optional'],
  },
  {
    name: 'a method of an exported object',
    file: CASE,
    code: `export const handed = { read(first: string, second?: string) { return first + (second ?? ''); } };\n${types}`,
    refused: ['optional'],
  },
  {
    name: 'a function that a handed-out function returns',
    file: CASE,
    code: `export const handed = (first: string) => (second?: string) => first + (second ?? '');\n${types}`,
    refused: ['optional'],
  },
  {
    name: 'a callback type in a parameter of a handed-out function',
    file: CASE,
    code: `export const handed = (first: string, each: (item: string, at?: number) => void) => each(first);\n${types}`,
    refused: ['optional'],
  },
  {
    name: 'a function reached through a named type',
    file: CASE,
    code: `type Reader = (first: string, second?: string) => string;\n${handed}\nexport type Handed = { read: Reader };\nexport type Shape = { shape: string };`,
    refused: ['optional'],
  },
  {
    name: 'a function reached through a type argument',
    file: CASE,
    code: `export const handed = async (first: string) => ({ read: (second?: string) => first + (second ?? '') });\n${types}`,
    refused: ['optional'],
  },
  {
    name: 'a key below a generic type that grows at every level',
    file: JOB,
    code: job(
      'export type Grow<Value> = { more?: string; next: Grow<[Value]> };',
      "export function strict(first: string, grow: Grow<string>) { return first + (grow.more ?? ''); }",
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a function below a type argument of a generic type that another argument entered before',
    file: CASE,
    code: `${handed}\nexport type Box<Value> = { value: Value };\nexport type Handed = { first: Box<string>; second: Box<{ read(first: string, second?: string): string }> };\nexport type Shape = { shape: string };`,
    refused: ['optional'],
  },
  {
    name: 'a function behind ten types',
    file: CASE,
    code: `${handed}\nexport type Handed = ${'{ next: '.repeat(9)}{ read(first: string, second?: string): string }${' }'.repeat(9)};\nexport type Shape = { shape: string };`,
    refused: ['optional'],
  },
  {
    name: 'a default before a required parameter',
    file: JOB,
    code: job("export function strict(first = 'x', second: string) { return first + second; }"),
    refused: ['optional'],
  },
  {
    name: 'a trailing parameter whose type takes void',
    file: JOB,
    code: job(
      'export function strict(first: string, second: void) { return first + String(second); }',
    ),
    refused: ['optional'],
  },
  {
    name: 'a rest parameter whose tuple has an optional element',
    file: JOB,
    code: job(
      "export function strict(first: string, ...more: [string, string?]) { return first + more.join(''); }",
    ),
    refused: ['optional'],
  },
  {
    name: 'an overload that takes fewer parameters than another',
    file: JOB,
    code: [
      'export function strict(first: string): string;',
      'export function strict(first: string, second: string): string;',
      "export function strict(first: string, second?: string) { return first + (second ?? ''); }",
      loose,
      shown,
    ].join('\n'),
    refused: ['optional'],
  },
  {
    name: 'a key of a named type',
    file: JOB,
    code: job('interface Parts { second?: string }', bagOf('parts: Parts')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of an intersection',
    file: JOB,
    code: job(bagOf('parts: { first: string } & { second?: string }')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of a part of a union',
    file: JOB,
    code: job(bagOf('parts: { second?: string } | string')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of the constraint of a type parameter',
    file: JOB,
    code: job(
      'export function strict<Parts extends { second?: string }>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: "an optional method of a parameter's type",
    file: JOB,
    code: job(bagOf('parts: { second?(): string }')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of a class',
    file: JOB,
    code: job('class Parts { declare readonly second?: string; }', bagOf('parts: Parts')),
    refused: ['optionalkey'],
  },
  {
    name: 'an own key of a type that extends a type of a library',
    file: JOB,
    code: job(
      'interface Parts extends PropertyDescriptor { second?: string }',
      bagOf('parts: Parts'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'an element of a tuple that may be left out',
    file: JOB,
    code: job(bagOf('parts: [string, string?]')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of an element that a rest parameter takes',
    file: JOB,
    code: job(bagOf('...parts: { second?: string }[]')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of a key',
    file: JOB,
    code: job(bagOf('parts: { inner: { second?: string } }')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key in an element of a list',
    file: JOB,
    code: job(bagOf('parts: { second?: string }[]')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key in an element of a tuple',
    file: JOB,
    code: job(bagOf('parts: [string, { second?: string }]')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below a type argument of a type of a library',
    file: JOB,
    code: job(bagOf('parts: Promise<{ second?: string }>')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below a type argument of a type of adx, read once through its own key',
    file: JOB,
    code: job('interface Box<Inner> { inner: Inner }', bagOf('parts: Box<{ second?: string }>')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of a recursive type, read once',
    file: JOB,
    code: job('interface Tree { second?: string; children: Tree[] }', bagOf('parts: Tree')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below a generic type that grows through an intersection',
    file: JOB,
    code: job(
      'export type Grow<Value> = { more?: string; next: Grow<[Value]> & { tag: string } };',
      "export function strict(first: string, grow: Grow<string>) { return first + (grow.more ?? ''); }",
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below a generic type that grows through a mapped type of a library',
    file: JOB,
    code: job(
      'export type Grow<Value> = { next: Partial<Grow<[Value]>> };',
      'export function strict(first: string, grow: Grow<string>) { return first + JSON.stringify(grow); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key a mapped type makes, with no declaration of its own',
    file: JOB,
    code: job(bagOf("parts: { [Key in 'second']?: string }")),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of a part of a union that is the constraint of a type parameter',
    file: JOB,
    code: job(
      'export function strict<Parts extends { second?: string } | string>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key in an element of a list that is the constraint of a type parameter',
    file: JOB,
    code: job(
      'export function strict<Parts extends { second?: string }[]>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below a type argument of an alias of a library',
    file: JOB,
    code: job(bagOf('parts: Record<string, { second?: string }>')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below a generic type of adx nested in itself',
    file: JOB,
    code: job(
      'interface Box<Inner> { inner: Inner }',
      bagOf('parts: Box<Box<{ second?: string }>>'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key that an alias of a library drops',
    file: JOB,
    code: job(bagOf("parts: Pick<{ first: string; second?: string }, 'first'>")),
  },
  {
    name: 'a key below an object type of a library that shares its declaration with the one above it',
    file: JOB,
    code: job(
      "import { z } from 'zod';",
      'const Inner = z.object({ second: z.string().optional() });',
      'const Outer = z.object({ inner: Inner });',
      bagOf('parts: z.output<typeof Outer>'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a type parameter that stands below its own constraint',
    file: JOB,
    code: job(
      'export function strict<Parts extends Parts[]>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
  },
  {
    name: 'a type parameter whose constraint names it below an alias of a library',
    file: JOB,
    code: job(
      'export function strict<Parts extends Record<string, Parts>>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
  },
  {
    name: 'a key below the index signature of a class of adx',
    file: JOB,
    code: job('class Bag { [key: string]: { second?: string } }', bagOf('parts: Bag')),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below the index signature of an interface that names this',
    file: JOB,
    code: job(
      'interface Bag { [key: string]: { second?: string } | Bag; self: this }',
      bagOf('parts: Bag'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a non-generic alias in itself through a union',
    file: JOB,
    code: job('type Json = string | { second?: string } | Json[];', bagOf('parts: Json')),
    refused: ['optionalkey'],
  },
  {
    name: 'a non-generic alias in itself through a tuple',
    file: JOB,
    code: job('type Pair = [string, Pair?];', bagOf('parts: Pair')),
    refused: ['optionalkey'],
  },
  {
    name: 'a type parameter below its constraint through a type of adx',
    file: JOB,
    code: job(
      'interface Box<Inner> { inner: Inner; second?: string }',
      'export function strict<Parts extends Box<Parts>>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a type parameter below its constraint through a tuple',
    file: JOB,
    code: job(
      'export function strict<Parts extends [Parts, { second?: string }]>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a type parameter below its constraint through a union with a list',
    file: JOB,
    code: job(
      'export function strict<Parts extends { second?: string } | Parts[]>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a type parameter below its constraint through a function type',
    file: JOB,
    code: job(
      'export function strict<Parts extends (given: Parts) => void>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
  },
  {
    name: 'a type parameter below its constraint through the index signature of a type literal',
    file: JOB,
    code: job(
      'export function strict<Parts extends { [key: string]: Parts | { second?: string } }>(first: string, parts: Parts) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'two type parameters that name each other',
    file: JOB,
    code: job(
      'export function strict<First extends Second[], Second extends First | { second?: string }>(first: string, parts: Second) { return first + JSON.stringify(parts); }',
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a class that names itself',
    file: JOB,
    code: job('class Chain { declare readonly next?: Chain }', bagOf('parts: Chain')),
    refused: ['optionalkey'],
  },
  {
    name: 'a mapped type of adx over itself',
    file: JOB,
    code: job(
      'type Deep<Value> = { [Key in keyof Value]?: Deep<Value[Key]> };',
      bagOf('parts: Deep<{ inner: { second: string } }>'),
    ),
    refused: ['optionalkey', 'optionalkey'],
  },
  {
    name: 'a conditional type of adx over itself',
    file: JOB,
    code: job(
      'interface Wrap<Inner> { inner: Inner }',
      'type Unwrapped<Value> = Value extends Wrap<infer Inner> ? Unwrapped<Inner> : Value;',
      bagOf('parts: Unwrapped<Wrap<Wrap<{ second?: string }>>>'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key of a type that stands in two members of a union, required by an intersection in the first only',
    file: JOB,
    code: job(
      'type Opts = { second?: string };',
      bagOf('parts: (Opts & { second: string }) | (Opts & { third: string })'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'a key below a generic type of adx that stands in itself under a mapped type of a library',
    file: JOB,
    code: job(
      'interface Box<Inner> { inner: Inner }',
      bagOf('parts: Box<Readonly<Box<{ second?: string }>>>'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: 'an interface with twelve keys of its own type, one of them optional',
    file: JOB,
    code: job(
      'interface Net { a: Net; b: Net; c: Net; d: Net; e: Net; f: Net; g: Net; h: Net; i: Net; j: Net; k: Net; l?: Net }',
      bagOf('parts: Net'),
    ),
    refused: ['optionalkey'],
  },
  {
    name: "a key a type's second place in a walk reaches, where a stop cut its first reading short",
    file: JOB,
    code: job(
      'interface Deep { deep: string }',
      'interface Box<Inner> { inner: Partial<Inner>; side: Link }',
      'interface Link { to: Box<Deep> }',
      bagOf('parts: Box<{ link: Link }>'),
    ),
    refused: ['optionalkey', 'optionalkey'],
  },
  {
    name: "a key a library's alias drops, below a generic type of adx that names itself",
    file: JOB,
    code: job(
      "interface Box<Inner> { inner: Pick<Inner, 'a'>; self: Box<Inner> }",
      bagOf('parts: Box<{ a: string; b?: string }>'),
    ),
  },
  {
    name: 'a type of a library nested in itself with arguments that shrink',
    file: JOB,
    code: job(bagOf('parts: Record<string, Record<string, { second?: string }>>')),
    refused: ['optionalkey'],
  },
  {
    name: 'a type of a library nested in itself, whose inner argument holds the outer one and does not grow',
    file: JOB,
    code: job(bagOf('parts: Record<string, Record<string | number, boolean>>')),
  },
  {
    name: 'a type of adx that names lists of lists of itself',
    file: JOB,
    code: job('interface Grid { cells: Grid[][] }', bagOf('parts: Grid[]')),
  },
  {
    name: 'an index signature',
    file: JOB,
    code: job(bagOf('parts: Record<string, string>, more: { [key: string]: string }')),
  },
  {
    name: 'a new that leaves out a parameter of a public class',
    file: USE,
    code: "import { Made } from '../kit/index.ts';\nexport const a = new Made('a');",
    refused: ['omitted'],
  },
  {
    name: 'a method call that leaves out a parameter of a public type',
    file: USE,
    code: "import { Made } from '../kit/index.ts';\nexport const a = new Made('a', 'b').read('a');",
    refused: ['omitted'],
  },
  {
    name: 'an optional call that leaves out a parameter of a public function',
    file: USE,
    code: "import { open } from '../kit/index.ts';\nexport const a = open?.('a');",
    refused: ['omitted'],
  },
  {
    name: 'a call of super that leaves out a parameter of a public class',
    file: USE,
    code: "import { Made } from '../kit/index.ts';\nexport class Wide extends Made { constructor() { super('a'); } }",
    refused: ['omitted'],
  },
  {
    name: 'a call inside adx of a shorter overload of a public function',
    file: OPEN,
    code: [
      'export function open(first: string): string;',
      'export function open(first: string, second: string): string;',
      "export function open(first: string, second?: string) { return first + (second ?? ''); }",
      "export const a = open('a');",
    ].join('\n'),
    refused: ['omitted'],
  },
  {
    name: 'a limit: a call that spreads its arguments',
    file: USE,
    code: "import { open } from '../kit/index.ts';\nconst given: [string] = ['a'];\nexport const a = open(...given);",
  },
  {
    name: 'a limit: a call through call',
    file: USE,
    code: "import { open } from '../kit/index.ts';\nexport const a = open.call(undefined, 'a');",
  },
  {
    name: 'a limit: a call through a variable typed with fewer parameters',
    file: USE,
    code: "import { open } from '../kit/index.ts';\nconst short: (first: string) => string = open;\nexport const a = short('a');",
  },
  {
    name: 'a limit: a tagged template',
    file: USE,
    code: "import { Made } from '../kit/index.ts';\nexport const a = new Made('a', 'b').read`a`;",
  },
];

for (const { name, file, code, refused } of CASES) {
  test(`optionalparam ${refused === undefined ? 'lets through' : 'refuses'} ${name}`, async () => {
    for (const form of await messageIdsOf('adx/optionalparam', code, file))
      assert.deepEqual(form.messageIds, refused ?? [], `the form ${form.form}:\n${form.code}`);
  });
}

test('optionalparam fails the run when the option public names a door that does not exist', async () => {
  const tree = new URL('../fixtures/lint/', import.meta.url);
  const eslint = new ESLint({
    cwd: tree.pathname,
    overrideConfigFile: new URL('../../eslint.config.ts', import.meta.url).pathname,
    overrideConfig: {
      files: [`${JOB.split('/')[0]}/**/*.ts`],
      rules: { 'adx/optionalparam': ['error', { public: ['kti/index.ts'] }] },
    },
  });
  const filePath = new URL(JOB, tree).pathname;
  await assert.rejects(
    eslint.lintText(await readFile(filePath, 'utf8'), { filePath }),
    /kti\/index\.ts/,
  );
});

const GROWING = [
  {
    name: 'a type of a library that grows at every level through its own index signature',
    code: job("import type { Grow } from './grow.d.ts';", bagOf('parts: Grow<string>')),
    named: /the export 'strict' of the door 'list\/index\.ts' has the type '.*Grow<string>/,
  },
  {
    name: 'a type of a library that moves an argument of the caller to a value below its growth',
    code: job(
      "import type { Swap } from './grow.d.ts';",
      bagOf('parts: Swap<{ first?: string }, { second?: string }>'),
    ),
    named: /the export 'strict' of the door 'list\/index\.ts' has the type '.*Swap</,
  },
  {
    name: "a type of a library that grows, below a private member of a class in a parameter's type",
    code: job(
      "import type { Grow } from './grow.d.ts';",
      'class Holder { #grow: Grow<string> = {}; }',
      bagOf('parts: Holder'),
    ),
    named: /the parameter 'parts' \(list\/job\.ts:\d+\) has the type 'Holder'/,
  },
];

for (const { name, code, named } of GROWING) {
  test(`optionalparam fails the run on ${name}`, async t => {
    const tree = new URL('../fixtures/lint/', import.meta.url);
    const eslint = new ESLint({
      cwd: tree.pathname,
      overrideConfigFile: new URL('../../eslint.config.ts', import.meta.url).pathname,
    });
    const filePath = new URL(JOB, tree).pathname;
    // The project service keeps the last text it linted at a path, so the test ends on the file's.
    t.after(async () => eslint.lintText(await readFile(filePath, 'utf8'), { filePath }));
    await assert.rejects(eslint.lintText(code, { filePath }), named);
  });
}
