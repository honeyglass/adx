import assert from 'node:assert/strict';
import { test } from 'node:test';
import { messageIdsOf } from '../utils/forms.ts';

const SEALED = 'core/accepted.sealed.ts';
const ORDINARY = 'core/job.ts';
const OUTSIDE = 'tool/use.ts';

const whole = `
let read: (value: unknown) => object | undefined;

class Accepted {
  readonly #input: object;

  static {
    read = value =>
      typeof value === 'object' && value !== null && #input in value ? value.#input : undefined;
  }

  constructor(input: object) {
    this.#input = input;
  }
}
Object.freeze(Accepted);
Object.freeze(Accepted.prototype);

export type { Accepted };

export function judged(input: object) {
  return new Accepted(input);
}

export const inputOf = (value: unknown) => read(value);
`;
const frozen = '\nObject.freeze(Accepted);\nObject.freeze(Accepted.prototype);';
const made = (body: string) =>
  `${body}${frozen}\nexport function judged(input: object) { return new Accepted(input); }`;

type Case = { name: string; file: string; code: string; refused?: string[] };

const CASES: Case[] = [
  {
    name: 'a sealed class: private fields, made here, exported as a type',
    file: SEALED,
    code: whole,
  },
  {
    name: 'a limit: a function of the sealed file hands the private fact out',
    file: SEALED,
    code: `let fact: (accepted: Accepted) => { open: boolean };\nclass Accepted { readonly #input: { open: boolean }; static { fact = accepted => accepted.#input; } constructor(input: { open: boolean }) { this.#input = input; } }${frozen}\nexport type { Accepted };\nexport const judged = (input: { open: boolean }) => new Accepted(input);\nexport const factOf = (accepted: Accepted) => fact(accepted);`,
  },
  {
    name: 'a getter an instance carries',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } get input() { return this.#input; } }\nexport type { Accepted };`,
    ),
  },
  {
    name: 'a method an instance carries',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } fact() { return this.#input; } }\nexport type { Accepted };`,
    ),
  },
  {
    name: 'a class that extends a sealed class of its own file',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nclass Wide extends Accepted { readonly #more: object; constructor(input: object) { super(input); this.#more = input; } get more() { return this.#more; } }\nObject.freeze(Wide);\nObject.freeze(Wide.prototype);\nexport type { Accepted, Wide };\nexport const wide = (input: object) => new Wide(input);`,
    ),
  },
  {
    name: 'a type parameter that stands in a private field only, marked out',
    file: SEALED,
    code: made(
      `class Accepted<out Field extends string = string> { readonly #input: object; readonly #field: Field | undefined = undefined; constructor(input: object) { this.#input = input; } get size() { return [this.#input, this.#field].length; } }\nexport type { Accepted };`,
    ),
  },
  {
    name: 'a type parameter no member names, marked in out',
    file: SEALED,
    code: made(
      `class Accepted<in out Field extends string = string> { readonly #input: object; constructor(input: object) { this.#input = input; } get size() { return [this.#input].length; } }\nexport type { Accepted };`,
    ),
  },
  {
    name: 'a type parameter a method names, without a mark',
    file: SEALED,
    code: made(
      `class Accepted<Field extends string = string> { readonly #input: object; constructor(input: object) { this.#input = input; } take(field: Field) { return [this.#input, field]; } }\nexport type { Accepted };`,
    ),
  },
  {
    name: 'a call of the guard the sealed file itself declares',
    file: OUTSIDE,
    code: `import { isPlanned } from '../core/planned.sealed.ts';\nexport const a = (value: unknown) => (isPlanned(value) ? 1 : 0);`,
  },
  {
    name: 'a sealed value read by a function of its file',
    file: OUTSIDE,
    code: `import { descriptionOf } from '../core/planned.sealed.ts';\nimport type { Planned } from '../core/planned.sealed.ts';\nexport const a = (value: Planned) => descriptionOf(value);`,
  },
  {
    name: 'a member of a list of sealed values',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = (values: Planned[]) => values.length;`,
  },
  {
    name: 'a class of an ordinary file, exported as a value',
    file: ORDINARY,
    code: `export class Handle { readonly kind = 'in'; }`,
  },
  {
    name: 'a class of an ordinary file that stays inside',
    file: ORDINARY,
    code: `class Inner { size = 0 }\nexport const size = () => new Inner().size;`,
  },
  {
    name: 'a class with only private fields, exported as a value',
    file: ORDINARY,
    code: `export class Counter { #count = 0; next() { this.#count += 1; return this.#count; } }`,
  },
  {
    name: 'a class with only private fields that stays inside',
    file: ORDINARY,
    code: `class Inner { #size = 0; get size() { return this.#size; } }\nexport const size = () => new Inner().size;`,
  },
  {
    name: 'a type guard to a class of an ordinary file',
    file: OUTSIDE,
    code: `class Plain { size = 0 }\nexport const isPlain = (value: object): value is Plain => value instanceof Plain;`,
  },
  {
    name: 'a call of a type guard for any type that names an ordinary type',
    file: OUTSIDE,
    code: `const is = <Held>(value: unknown): value is Held => value !== undefined;\nexport const a = (value: object) => (is<Error>(value) ? value : undefined);`,
  },
  {
    name: 'a type guard inside the sealed file',
    file: SEALED,
    code: `let has: (value: object) => boolean;\nclass Accepted { readonly #input: object; static { has = value => #input in value; } constructor(input: object) { this.#input = input; } }${frozen}\nexport type { Accepted };\nexport const judged = (input: object) => new Accepted(input);\nexport const isAccepted = (value: object): value is Accepted => has(value);`,
  },
  {
    name: 'a brand check by the private field, in a static block',
    file: SEALED,
    code: `let has: (value: unknown) => boolean;\nclass Accepted { readonly #input: object; static { has = value => typeof value === 'object' && value !== null && #input in value; } constructor(input: object) { this.#input = input; } }${frozen}\nexport type { Accepted };\nexport const judged = (input: object) => new Accepted(input);\nexport const isMade = (value: unknown) => has(value);`,
  },
  {
    name: 'a field that can be read',
    file: SEALED,
    code: made(
      `class Accepted { readonly input: object; constructor(input: object) { this.input = input; } }\nexport type { Accepted };`,
    ),
    refused: ['field'],
  },
  {
    name: 'exported as a value at its declaration',
    file: SEALED,
    code: made(
      `export class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }`,
    ),
    refused: ['value'],
  },
  {
    name: 'exported as a value in a list',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport { Accepted };`,
    ),
    refused: ['value'],
  },
  {
    name: 'exported as the default',
    file: SEALED,
    code: `export default class Accepted { readonly #input: object = {}; }${frozen}\nexport const judged = () => new Accepted();`,
    refused: ['value'],
  },
  {
    name: 'handed on as a value',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };\nexport const maker = () => Accepted;`,
    ),
    refused: ['used'],
  },
  {
    name: 'made by no code of the file',
    file: SEALED,
    code: `class Accepted { readonly #input: object = {}; }${frozen}\nexport type { Accepted };`,
    refused: ['unmade'],
  },
  {
    name: 'a sealed file without a class',
    file: SEALED,
    code: `export const judged = (input: object) => input;`,
    refused: ['empty'],
  },
  {
    name: 'an abstract class',
    file: SEALED,
    code: made(
      `abstract class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    ),
    refused: ['extended'],
  },
  {
    name: 'a class that extends a class of another file',
    file: SEALED,
    code: made(
      `class Accepted extends Error { readonly #input: object; constructor(input: object) { super(); this.#input = input; } }\nexport type { Accepted };`,
    ),
    refused: ['extended'],
  },
  {
    name: 'a type parameter that stands in a private field only, without a mark',
    file: SEALED,
    code: made(
      `class Accepted<Field extends string = string> { readonly #input: object; readonly #field: Field | undefined = undefined; constructor(input: object) { this.#input = input; } get size() { return [this.#input, this.#field].length; } }\nexport type { Accepted };`,
    ),
    refused: ['unmarked'],
  },
  {
    name: 'a type parameter no member names, marked out alone',
    file: SEALED,
    code: made(
      `class Accepted<out Field extends string = string> { readonly #input: object; constructor(input: object) { this.#input = input; } get size() { return [this.#input].length; } }\nexport type { Accepted };`,
    ),
    refused: ['unmarked'],
  },
  {
    name: 'a type parameter no member names, without a mark',
    file: SEALED,
    code: made(
      `class Accepted<Field extends string = string> { readonly #input: object; constructor(input: object) { this.#input = input; } get size() { return [this.#input].length; } }\nexport type { Accepted };`,
    ),
    refused: ['unmarked'],
  },
  {
    name: 'a public static method',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } static input(value: Accepted) { return value.#input; } }\nexport type { Accepted };`,
    ),
    refused: ['static'],
  },
  {
    name: 'a public static field',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; static count = 0; constructor(input: object) { this.#input = input; } get input() { return this.#input; } }\nexport type { Accepted };`,
    ),
    refused: ['static'],
  },
  {
    name: 'a class nothing freezes',
    file: SEALED,
    code: `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } get input() { return this.#input; } }\nObject.freeze(Accepted.prototype);\nexport type { Accepted };\nexport function judged(input: object) { return new Accepted(input); }`,
    refused: ['unfrozen'],
  },
  {
    name: 'a prototype nothing freezes',
    file: SEALED,
    code: `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } get input() { return this.#input; } }\nObject.freeze(Accepted);\nexport type { Accepted };\nexport function judged(input: object) { return new Accepted(input); }`,
    refused: ['unfrozen'],
  },
  {
    name: 'the form of a sealed class in an ordinary file',
    file: ORDINARY,
    code: `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };\nexport const judged = (input: object) => new Accepted(input);`,
    refused: ['elsewhere'],
  },
  {
    name: 'only private fields, and it leaves by an alias',
    file: ORDINARY,
    code: `class Proof { readonly #input: object; constructor(input: object) { this.#input = input; } get input() { return this.#input; } }\nexport type Proven = Proof;\nexport const proven = (input: object) => new Proof(input);`,
    refused: ['alias'],
  },
  {
    name: 'only private fields, and it leaves by what an exported function answers',
    file: ORDINARY,
    code: `class Pass { readonly #input: object; constructor(input: object) { this.#input = input; } get input() { return this.#input; } }\nexport const passed = (input: object) => new Pass(input);`,
    refused: ['alias'],
  },
  {
    name: 'only private fields, and it leaves by what an exported function takes',
    file: ORDINARY,
    code: `class Pass { readonly #input: object; constructor(input: object) { this.#input = input; } get input() { return this.#input; } }\nconst made = new Pass({});\nexport const ran = (pass: Pass = made) => pass.input;`,
    refused: ['alias'],
  },
  {
    name: 'a type guard to a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const isPlanned = (value: object): value is Planned => 'description' in value;`,
    refused: ['claimed'],
  },
  {
    name: 'an assertion to a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport function planned(value: object): asserts value is Planned { if ('description' in value === false) throw new Error('no description'); }`,
    refused: ['claimed'],
  },
  {
    name: 'a type guard to what makes a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\ntype Maker = new (input: object) => Planned;\nexport const isMaker = (value: object): value is Maker => typeof value === 'function';`,
    refused: ['claimed'],
  },
  {
    name: 'a call of a type guard for any type that names a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nconst is = <Held>(value: unknown): value is Held => value !== undefined;\nexport const a = (value: object) => (is<Planned>(value) ? value : undefined);`,
    refused: ['claimed'],
  },
  {
    name: 'a type guard to a list of a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const arePlanned = (value: object): value is Planned[] => Array.isArray(value);`,
    refused: ['claimed'],
  },
  {
    name: 'a getter of a sealed value read outside its file',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = (value: Planned) => value.description;`,
    refused: ['member'],
  },
  {
    name: 'a method of a sealed value called outside its file',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = (value: Planned) => value.again();`,
    refused: ['member'],
  },
  {
    name: 'a member of a sealed value that may be missing, read outside its file',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = (value: Planned | undefined) => value?.description;`,
    refused: ['member'],
  },
  {
    name: 'a field written as a parameter of the constructor, with readonly, public, protected or private',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; constructor(input: object, readonly first: object, public second: object, protected third: object, private fourth: object) { this.#input = input; } }\nexport type { Accepted };`,
    ).replace('new Accepted(input)', 'new Accepted(input, input, input, input, input)'),
    refused: ['field', 'field', 'field', 'field'],
  },
  {
    name: "a field marked with TypeScript's private, not #",
    file: SEALED,
    code: made(
      `class Accepted { private readonly input: object; constructor(input: object) { this.input = input; } }\nexport type { Accepted };`,
    ),
    refused: ['field'],
  },
  {
    name: 'an index signature of a sealed class',
    file: SEALED,
    code: made(
      `class Accepted { readonly #input: object; [key: string]: unknown; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    ),
    refused: ['field'],
  },
  {
    name: 'a member of a sealed value read outside its file by a destructuring pattern',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const declared = (value: Planned) => { const { description } = value; return description; };\nexport const assigned = (value: Planned) => { let description = ''; ({ description } = value); return description; };\nexport const taken = ({ description }: Planned) => description;`,
    refused: ['member', 'member', 'member'],
  },
  {
    name: "a member of a sealed value read outside its file by a text key, value['description']",
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = (value: Planned) => value['description'];`,
    refused: ['member'],
  },
  {
    name: 'a member of a sealed value read in another sealed file',
    file: SEALED,
    code: `import type { Planned } from './planned.sealed.ts';\n${made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    )}\nexport const describe = (value: Planned) => value.description;`,
    refused: ['member'],
  },
  {
    name: 'a type guard to a sealed class in another sealed file',
    file: SEALED,
    code: `import type { Planned } from './planned.sealed.ts';\n${made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    )}\nexport const isPlanned = (value: object): value is Planned => 'description' in value;`,
    refused: ['claimed'],
  },
  {
    name: 'a type guard in a sealed file to a union of its own class and the class of another sealed file',
    file: SEALED,
    code: `import type { Planned } from './planned.sealed.ts';\n${made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    )}\nexport const isEither = (value: object): value is Accepted | Planned => 'description' in value;`,
    refused: ['claimed'],
  },
  {
    name: "a call in a sealed file of a guard whose type argument names another sealed file's class beside its own",
    file: SEALED,
    code: `import type { Planned } from './planned.sealed.ts';\n${made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    )}\nconst is = <Held>(value: unknown): value is Held => value !== undefined;\nexport const either = (value: object) => (is<Accepted | Planned>(value) ? value : undefined);`,
    refused: ['claimed'],
  },
  {
    name: "a member read in a sealed file of a value typed as a union of its own class and another sealed file's class",
    file: SEALED,
    code: `import type { Planned } from './planned.sealed.ts';\n${made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    )}\nexport const maker = (value: Accepted | Planned) => value.constructor;`,
    refused: ['member'],
  },
  {
    name: 'a member read outside its file of a value typed as an intersection with a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = (value: Planned & { extra: string }) => value.extra;`,
    refused: ['member'],
  },
  {
    name: 'an interface merged with a sealed class in its file',
    file: SEALED,
    code: `${made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    )}\ninterface Accepted { input: object }`,
    refused: ['field'],
  },
  {
    name: 'a namespace merged with a sealed class',
    file: SEALED,
    code: `${made(
      `class Accepted { readonly #input: object; constructor(input: object) { this.#input = input; } }\nexport type { Accepted };`,
    )}\nnamespace Accepted { export const count = 0; }`,
    refused: ['static'],
  },
  {
    name: 'an interface of another file merged with a sealed class by a module augmentation',
    file: OUTSIDE,
    code: `declare module '../core/planned.sealed.ts' { interface Planned { extra: object } }\nexport {};`,
    refused: ['field'],
  },
  {
    name: 'a member read outside its file of a value typed as a type parameter constrained to a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = <Held extends Planned>(value: Held) => value.constructor;`,
    refused: ['member'],
  },
  {
    name: 'a member read outside its file of an element of a list typed as a type parameter constrained to a list of a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const a = <Held extends Planned[]>(values: Held) => values[0].description;`,
    refused: ['member'],
  },
  {
    name: 'a type guard outside its file to a type parameter constrained to a sealed class',
    file: OUTSIDE,
    code: `import type { Planned } from '../core/planned.sealed.ts';\nexport const isHeld = <Held extends Planned>(value: object): value is Held => 'description' in value;`,
    refused: ['claimed'],
  },
];

for (const { name, file, code, refused } of CASES) {
  test(`sealedfile ${refused === undefined ? 'lets through' : 'refuses'} ${name}`, async () => {
    for (const form of await messageIdsOf('adx/sealedfile', code, file))
      assert.deepEqual(form.messageIds, refused ?? [], `the form ${form.form}:\n${form.code}`);
  });
}
