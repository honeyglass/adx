import assert from 'node:assert/strict';
import { test } from 'node:test';
import { messageIdsOf } from '../utils/forms.ts';

const USE = 'cli/use.ts';
const SWITCH = '@typescript-eslint/switch-exhaustiveness-check';

const sample = (...lines: string[]) =>
  [
    "import type { Token, TokenType } from './token.d.ts';",
    'declare const token: Token;',
    "type Kind = 'list' | 'read' | 'effect';",
    "type Side = 'caller' | 'tool';",
    'type ExitCode = 0 | 1 | 2;',
    "type Place = { kind: 'env' | 'marker' | 'cwd' | 'fixed' };",
    "type Entry = 'file' | 'directory' | 'link' | 'other';",
    "type Way = 'real' | 'served' | { mock: string };",
    'declare const kind: Kind;',
    'declare const other: Kind;',
    'declare const side: Side;',
    'declare const exitCode: ExitCode;',
    'declare const place: Place | undefined;',
    'declare const maybe: Kind | undefined;',
    'declare const way: Way;',
    'declare const text: string;',
    'declare const part: unknown;',
    'declare const flag: boolean;',
    'declare const KNOWN: Set<string>;',
    'declare const TABLE: Record<Kind, number>;',
    'declare const PART: Partial<Record<Kind, number>>;',
    ...lines,
    'export {};',
  ].join('\n');

const partOf = (line: string) =>
  `export const a = (entry: Entry) => { switch (entry) { case 'file': case 'link': { ${line} } case 'directory': case 'other': return undefined; } };`;

type Case = {
  name: string;
  code: string;
  refused?: string[];
  /** The text each finding stands at, in the case as written. */
  at?: string[];
  /** The way out of each finding, where it is not the one of its message. */
  ways?: string[];
  /** The whole sentence of each finding, in the case as written. */
  says?: string[];
  rule?: string;
};

const LISTED =
  'Name each member in a switch without default, look it up in a table keyed by the list, or ask the owner of the list.';
const OTHERS = 'Name each text in a switch; its default holds the values that are no text.';
// The way out a sentence ends in, by its message.
const WAYS = new Map([
  ['compared', LISTED],
  ['subset', LISTED],
  ['text', LISTED],
  ['partial', 'Key the table by the list, so a new member does not compile without its entry.'],
]);

const everyKind = "case 'list': return 1; case 'read': return 2; case 'effect': return 3;";
const everyWord =
  "case 'string': case 'number': case 'bigint': case 'boolean': case 'symbol': case 'undefined': case 'object': case 'function': return 1;";
const switched = (value: string, cases: string) =>
  `export function a() { switch (${value}) { ${cases} } }`;

const COMPARED: Case[] = [
  {
    name: 'one member by ===',
    code: sample("export const a = kind === 'list';"),
    refused: ['compared'],
  },
  {
    name: 'one member by !==',
    code: sample("export const a = kind !== 'effect';"),
    refused: ['compared'],
  },
  {
    name: 'the member on the left',
    code: sample("export const a = 'list' === kind;"),
    refused: ['compared'],
  },
  {
    name: 'a list of numbers',
    code: sample('export const a = exitCode === 2;'),
    refused: ['compared'],
  },
  {
    name: 'a member of an object that may be absent',
    code: sample("export const a = place?.kind === 'fixed';"),
    refused: ['compared'],
  },
  {
    name: 'a type parameter with the list as its limit',
    code: sample("export const a = <Value extends Kind>(value: Value) => value === 'list';"),
    refused: ['compared'],
  },
  {
    name: 'a list beside undefined',
    code: sample("export const a = maybe === 'list';"),
    refused: ['compared'],
  },
  {
    name: 'a chain, once: its second comparison meets a list of two',
    code: sample("if (kind !== 'list') { const a = kind === 'read'; console.log(a); }"),
    refused: ['compared'],
    at: ["kind !== 'list'"],
  },
  {
    name: 'a comparison with one of two texts beside another value',
    code: sample("export const a = way === 'real';"),
    ways: [OTHERS],
    refused: ['compared'],
  },
  {
    name: 'one member by == or !=',
    code: sample("export const a = kind == 'list';", "export const b = kind != 'read';"),
    refused: ['compared', 'compared'],
    at: ["kind == 'list'", "kind != 'read'"],
  },
  {
    name: 'one member by Object.is',
    code: sample("export const a = Object.is(kind, 'list');"),
    refused: ['compared'],
    at: ["Object.is(kind, 'list')"],
  },
  {
    name: 'an order compared with a member, by < or >',
    code: sample('export const a = exitCode < 2;', 'export const b = 0 > exitCode;'),
    refused: ['compared', 'compared'],
  },
  {
    name: 'a truth test of a list that holds 0',
    code: sample(
      'if (exitCode) console.log(text);',
      'export const a = !exitCode;',
      'export const b = exitCode ? 1 : 2;',
      'export const c = exitCode && text;',
      'export const d = exitCode || text;',
    ),
    refused: ['compared', 'compared', 'compared', 'compared', 'compared'],
    at: ['exitCode', 'exitCode', 'exitCode', 'exitCode', 'exitCode'],
  },
  {
    name: 'a truth test of a list that holds the empty text',
    code: sample("declare const mode: '' | 'dry' | 'wet';", 'export const a = mode ? 1 : 2;'),
    refused: ['compared'],
    at: ['mode'],
  },
  {
    name: 'a comparison with another list that lacks a member',
    code: sample(
      "declare const wider: 'list' | 'write' | 'remove';",
      'export const a = kind === wider;',
    ),
    refused: ['compared'],
  },
  {
    name: 'values of a list that holds 0 or the empty text, filtered by Boolean',
    code: sample(
      "declare const modes: ('' | 'dry' | 'wet')[];",
      'export const a = [exitCode, exitCode].filter(Boolean);',
      'export const b = modes.filter(Boolean);',
    ),
    refused: ['compared', 'compared'],
    at: ['Boolean', 'Boolean'],
  },
  {
    name: 'values of a list that holds 0 or the empty text, filtered by a function that answers the value',
    code: sample(
      "declare const modes: ('' | 'dry' | 'wet')[];",
      'declare const answers: { exitCode: ExitCode }[];',
      'const same = (one: ExitCode) => one;',
      'export const a = [exitCode, exitCode].filter(code => code);',
      'export const b = modes.find(mode => { return mode; });',
      'export const c = answers.findIndex(function (answer) { return flag && answer.exitCode; });',
      'export const d = modes.findLast(mode => mode);',
      'export const e = modes.findLastIndex(mode => mode);',
      'export const f = modes.some(mode => mode);',
      'export const g = [exitCode].every(same);',
      'const own = <Value,>(value: Value) => value;',
      'export const h = modes.filter(own);',
      'export const i = [exitCode].filter((same) satisfies (one: ExitCode) => ExitCode);',
    ),
    refused: Array.from({ length: 9 }, () => 'compared'),
    at: ['code', 'mode', 'answer.exitCode', 'mode', 'mode', 'mode', 'same', 'own', 'same'],
  },
  {
    name: "a library's list a value reaches through a call that takes a typeof, one member compared",
    code: sample(
      'declare const byWord: Map<string, TokenType>;',
      "export const a = byWord.get(typeof part) === 'Word';",
    ),
    refused: ['compared'],
  },
  {
    name: "a library's list of words of typeof, reached through a call that takes a typeof, one compared",
    code: sample(
      "import type { TokenValue } from './token.d.ts';",
      'declare const byType: Map<string, TokenValue>;',
      "export const a = byType.get(typeof part) === 'string';",
    ),
    refused: ['compared'],
  },
  {
    name: "a library's list kept in an object beside a typeof, read by a key in brackets, one member compared",
    code: sample(
      "import type { TokenValue } from './token.d.ts';",
      'declare const held: TokenValue;',
      'const row = { word: typeof part, held };',
      "export const a = row['held'] === 'string';",
    ),
    refused: ['compared'],
  },
  {
    name: "a library's list kept in a list beside a typeof, taken by a pattern, one member compared",
    code: sample(
      "import type { TokenValue } from './token.d.ts';",
      'declare const held: TokenValue;',
      'const [, one] = [typeof part, held];',
      "export const a = one === 'string';",
    ),
    refused: ['compared'],
  },
  {
    name: 'words adx writes beside the words of typeof, one compared',
    code: sample(
      "const kindOf = (value: unknown) => (value === null ? 'null' : typeof value);",
      "export const a = kindOf(part) === 'null';",
    ),
    refused: ['compared'],
    at: ["kindOf(part) === 'null'"],
  },
  {
    name: 'a member as the case of a switch over one member',
    code: sample("switch ('list') { case kind: console.log(text); }"),
    refused: ['compared'],
    at: ['kind'],
  },
  {
    name: 'members with a brand, compared with one of them',
    code: sample(
      'type Brand = { readonly brand: unique symbol };',
      "declare const marked: ('list' & Brand) | ('read' & Brand) | ('effect' & Brand);",
      "declare const read: 'read' & Brand;",
      'export const a = marked === read;',
    ),
    refused: ['compared'],
  },
  {
    name: 'a member put into a list by with, one entry compared',
    code: sample(
      'declare const values: Kind[];',
      "export const a = values.with(0, kind)[0] === 'list';",
    ),
    refused: ['compared'],
    at: ["values.with(0, kind)[0] === 'list'"],
  },
  { name: 'a list of two members', code: sample("export const a = side === 'caller';") },
  {
    name: 'typeof, the list of the language',
    code: sample("export const a = typeof part === 'string';"),
  },
  {
    name: 'a typeof in a parenthesis, compared',
    code: sample("export const a = (typeof part) === 'string';"),
  },
  {
    name: 'typeof as the argument of includes',
    code: sample("export const a = ['string', 'number'].includes(typeof part);"),
  },
  { name: 'a text that is no list', code: sample("export const a = text === 'list';") },
  {
    name: 'a switch, which the stock rule reads',
    code: sample("switch (kind) { case 'list': break; case 'read': break; case 'effect': break; }"),
  },
  { name: 'undefined beside a list', code: sample('export const a = maybe === undefined;') },
  { name: 'two values of one list', code: sample('export const a = kind === other;') },
  { name: 'a boolean', code: sample('export const a = flag === true;') },
  {
    name: 'a truth test of a list without 0 and the empty text',
    code: sample('export const a = maybe ? 1 : 2;'),
  },
  {
    name: 'the words of typeof kept in a variable and compared there',
    code: sample('const word = typeof part;', "export const a = word === 'string';"),
    refused: ['compared'],
    at: ["word === 'string'"],
  },
  {
    name: 'two texts beside any other text (`string & {}`), compared',
    code: sample(
      "declare const open: 'list' | 'read' | (string & {});",
      "export const a = open === 'list';",
    ),
  },
  {
    name: 'a limit: one text beside other values, compared',
    code: sample(
      "declare const play: { file: string } | { late: true } | 'missing';",
      "export const a = play === 'missing';",
    ),
  },
  {
    name: 'a limit: the texts told from the other value by typeof, then two texts compared',
    code: sample(
      "export const a = typeof way !== 'string' ? way.mock : way === 'real' ? '1' : '2';",
    ),
  },
  {
    name: 'a limit: a member of a part of two beside undefined, compared',
    code: sample(
      "declare const to: { entry: 'file' | 'link' | undefined };",
      "export const a = to.entry === 'file';",
    ),
  },
  {
    name: 'a limit: a part made by a predicate and compared',
    code: sample(
      "declare const stands: (one: Entry | undefined) => one is 'file' | 'link';",
      "export const a = (entry: Entry | undefined) => (stands(entry) ? entry === 'file' : false);",
    ),
  },
  {
    name: 'a limit: a type that decides by a member of the list',
    code: sample(
      "type Answer<Value extends Kind> = Value extends 'list' ? string : number;",
      'export declare const a: Answer<Kind>;',
    ),
  },
  {
    name: "one member of a library's list by ===",
    code: sample("export const a = token.type === 'Word';"),
    refused: ['compared'],
  },
  {
    name: 'a default that holds undefined beside every member',
    code: sample(switched('maybe', `${everyKind} default: return 0;`)),
  },
  {
    name: 'a switch over typeof that names every word, without a default',
    code: sample(switched('typeof part', everyWord)),
  },
  {
    name: 'a switch over two texts beside another value, with a default for the other',
    code: sample(
      switched(
        'way',
        "case 'real': return '1'; case 'served': return '2'; default: return way.mock;",
      ),
    ),
  },
];

const SUBSET: Case[] = [
  {
    name: 'a subset by includes',
    code: sample("export const a = ['list', 'read'].includes(kind);"),
    refused: ['subset'],
  },
  {
    name: 'a subset by has',
    code: sample('export const a = KNOWN.has(kind);'),
    refused: ['subset'],
  },
  {
    name: 'a subset by indexOf',
    code: sample("export const a = ['list'].indexOf(kind) !== -1;"),
    refused: ['subset'],
  },
  {
    name: 'a Map asked by get',
    code: sample("export const a = new Map<Kind, number>([['list', 1]]).get(kind);"),
    refused: ['subset'],
  },
  {
    name: 'a pattern asked by test',
    code: sample('export const a = /^l/.test(kind);'),
    refused: ['subset'],
  },
  {
    name: 'a subset by lastIndexOf',
    code: sample("export const a = ['list'].lastIndexOf(kind) !== -1;"),
    refused: ['subset'],
  },
  {
    name: 'a pattern asked by exec',
    code: sample('export const a = /^l/.exec(kind);'),
    refused: ['subset'],
  },
  {
    name: 'a text asked by startsWith or endsWith whether it holds the member',
    code: sample(
      'export const a = text.startsWith(kind);',
      'export const b = text.endsWith(kind);',
    ),
    refused: ['subset', 'subset'],
    at: ['text.startsWith(kind)', 'text.endsWith(kind)'],
  },
  {
    name: 'a subset by has, the method named in brackets',
    code: sample("export const a = KNOWN['has'](kind);"),
    refused: ['subset'],
  },
  {
    name: 'a subset by has behind ?.',
    code: sample(
      'declare const some: Set<string> | undefined;',
      'export const a = some?.has(kind);',
    ),
    refused: ['subset'],
  },
  {
    name: 'a subset by has through call',
    code: sample('export const a = Set.prototype.has.call(KNOWN, kind);'),
    refused: ['subset'],
  },
  {
    name: 'has handed over as a value where a member is taken',
    code: sample('export const a = [kind, other].filter(KNOWN.has, KNOWN);'),
    refused: ['subset'],
    at: ['KNOWN.has'],
  },
  {
    name: 'values of the list asked for one member by includes',
    code: sample("export const a = [kind, other].includes('list');"),
    refused: ['subset'],
  },
  {
    name: 'one entry of a Map read by a member written out',
    code: sample(
      'declare const counts: Map<Kind, number>;',
      "export const a = counts.get('list');",
    ),
  },
  {
    name: 'a subset asked of a tuple that holds every member',
    code: sample(
      "const KINDS = ['list', 'read', 'effect'] as const;",
      'export const a = KINDS.indexOf(kind);',
    ),
  },
  {
    name: 'a method of adx named get that takes the whole list',
    code: sample(
      'const owner = { get: (one: Kind) => TABLE[one] };',
      'export const a = owner.get(kind);',
    ),
  },
  {
    name: 'members of a list of adx in a list written in place, asked by includes with one member',
    code: sample("export const a = [kind, other].includes('list');"),
    refused: ['subset'],
    at: ["[kind, other].includes('list')"],
    says: [
      `'[kind, other].includes('list')' asks a subset of 3 members ("list", "read", "effect"). ${LISTED}`,
    ],
  },
  {
    name: 'a typeof in a list written in place, asked by includes with one of its words',
    code: sample("export const a = [typeof part].includes('string');"),
    refused: ['subset'],
    at: ["[typeof part].includes('string')"],
  },
];

const TEXT: Case[] = [
  {
    name: 'a member asked by in',
    code: sample('export const a = kind in { list: 1 };'),
    refused: ['text'],
  },
  {
    name: 'a member asked by Object.hasOwn',
    code: sample('export const a = Object.hasOwn({ effect: true }, kind);'),
    refused: ['text'],
  },
  {
    name: 'compared with a text',
    code: sample('export const a = kind === text;'),
    refused: ['text'],
  },
  {
    name: 'a method of its text that answers no text',
    code: sample("export const a = kind.startsWith('e');"),
    refused: ['text'],
  },
  {
    name: 'in a template that is compared',
    code: sample("export const a = `${kind}` === 'effect';"),
    refused: ['text'],
  },
  {
    name: 'by some over texts',
    code: sample("export const a = ['read', 'list'].some(one => one === kind);"),
    refused: ['text'],
  },
  {
    name: 'a list of numbers compared with a number',
    code: sample('declare const ended: number;', 'export const a = ended !== exitCode;'),
    refused: ['text'],
  },
  {
    name: 'compared with an unknown value',
    code: sample('export const a = part === kind;'),
    refused: ['text'],
  },
  {
    name: 'a text made from a member by +, by String, by a method of its text or by a template, compared',
    code: sample(
      "export const a = kind + '' === 'list';",
      "export const b = String(kind) === 'list';",
      "export const c = kind.slice(0, 1).toUpperCase() === 'L';",
      "export const d = `a ${`the ${kind}`}` === 'a the list';",
    ),
    refused: ['text', 'text', 'text', 'text'],
    at: [
      "kind + '' === 'list'",
      "String(kind) === 'list'",
      "kind.slice(0, 1).toUpperCase() === 'L'",
      "`a ${`the ${kind}`}` === 'a the list'",
    ],
  },
  {
    name: 'a text made from a member in a switch',
    code: sample("switch (kind.toUpperCase()) { case 'LIST': break; default: break; }"),
    refused: ['text'],
    at: ['kind.toUpperCase()'],
  },
  {
    name: 'a text made from a member as a key',
    code: sample(
      'declare const LOOSE: Record<string, number>;',
      'export const a = LOOSE[`${kind}s`];',
    ),
    refused: ['text'],
    at: ['LOOSE[`${kind}s`]'],
  },
  {
    name: 'a text made from a member, asked by has',
    code: sample('export const a = KNOWN.has(`${kind}s`);'),
    refused: ['text'],
    at: ['KNOWN.has(`${kind}s`)'],
  },
  {
    name: 'the length of a member, compared',
    code: sample('export const a = kind.length === 4;'),
    refused: ['text'],
  },
  {
    name: 'one letter of a member, compared',
    code: sample("export const a = kind[0] === 'l';"),
    refused: ['text'],
  },
  {
    name: 'a member asked by hasOwnProperty',
    code: sample('export const a = PART.hasOwnProperty(kind);'),
    refused: ['text'],
  },
  {
    name: 'a member asked by Reflect.has',
    code: sample('export const a = Reflect.has(PART, kind);'),
    refused: ['text'],
  },
  {
    name: 'a truth test of a text made from a member',
    code: sample(
      'if (kind.slice(4)) console.log(text);',
      "export const a = kind.slice(4) || 'none';",
    ),
    refused: ['text', 'text'],
    at: ['kind.slice(4)', 'kind.slice(4)'],
  },
  {
    name: 'a text joined from a list that holds a member, compared',
    code: sample("export const a = [kind, 'x'].join('') === text;"),
    refused: ['text'],
    at: ["[kind, 'x'].join('') === text"],
  },
  {
    name: 'a member in a list written in place, asked for a text by includes',
    code: sample(
      'export const a = [kind, text].includes(text);',
      "export const b = [kind, text].includes('list');",
    ),
    refused: ['text', 'text'],
    at: ['[kind, text].includes(text)', "[kind, text].includes('list')"],
  },
  {
    name: 'a text made from a member behind ??, ||, &&, a comma or a conditional, compared',
    code: sample(
      'declare const none: string | undefined;',
      "export const a = (none ?? `${kind}`) === 'list';",
      "export const b = (none || `${kind}`) === 'list';",
      "export const c = (flag && `${kind}`) === 'list';",
      "export const d = (console.log(text), `${kind}`) === 'list';",
      "export const e = (flag ? `${kind}` : '') === 'list';",
      "export const f = (flag ? '' : none ?? `${kind}`) === 'list';",
    ),
    refused: ['text', 'text', 'text', 'text', 'text', 'text'],
    at: [
      "(none ?? `${kind}`) === 'list'",
      "(none || `${kind}`) === 'list'",
      "(flag && `${kind}`) === 'list'",
      "(console.log(text), `${kind}`) === 'list'",
      "(flag ? `${kind}` : '') === 'list'",
      "(flag ? '' : none ?? `${kind}`) === 'list'",
    ],
  },
  {
    name: 'a text made from a member, assigned and used as the value, compared',
    code: sample(
      'let kept: string | undefined;',
      "export const a = (kept = `${kind}`) === 'list';",
      "export const b = (kept ??= `${kind}`) === 'list';",
      "export const c = (kept ||= `${kind}`) === 'list';",
      "export const d = (kept &&= `${kind}`) === 'list';",
    ),
    refused: ['text', 'text', 'text', 'text'],
    at: [
      "(kept = `${kind}`) === 'list'",
      "(kept ??= `${kind}`) === 'list'",
      "(kept ||= `${kind}`) === 'list'",
      "(kept &&= `${kind}`) === 'list'",
    ],
  },
  {
    name: 'a text made from a member on the left of ??= or ||=, used as the value and compared',
    code: sample(
      'let own: Kind | undefined;',
      "export const a = ((own as string | undefined) ??= 'read') === 'list';",
      "export const b = ((own as string | undefined) ||= 'read') === 'list';",
    ),
    refused: ['text', 'text'],
    at: [
      "((own as string | undefined) ??= 'read') === 'list'",
      "((own as string | undefined) ||= 'read') === 'list'",
    ],
  },
  {
    name: 'a text made from a member in an assertion written before it, compared',
    code: sample("export const a = (<string>`${kind}`) === 'list';"),
    refused: ['text'],
    at: ["(<string>`${kind}`) === 'list'"],
  },
  {
    name: 'a text made from a member behind await, compared',
    code: sample("export const a = async () => (await `${kind}`) === 'list';"),
    refused: ['text'],
    at: ["(await `${kind}`) === 'list'"],
  },
  {
    name: 'a text made from a member in a parenthesis, as const, satisfies or !, compared',
    code: sample(
      "export const a = (`${kind}`) === 'list';",
      "export const b = (`${kind}` as const) === 'list';",
      "export const c = (`${kind}` satisfies string) === 'list';",
      "export const d = `${kind}`! === 'list';",
    ),
    refused: ['text', 'text', 'text', 'text'],
    at: [
      "(`${kind}`) === 'list'",
      "(`${kind}` as const) === 'list'",
      "(`${kind}` satisfies string) === 'list'",
      "`${kind}`! === 'list'",
    ],
  },
  {
    name: 'a member beside any text behind ??, ||, &&, a comma or a conditional, compared',
    code: sample(
      'declare const none: string | undefined;',
      "export const a = (none ?? kind) === 'list';",
      "export const b = (none || kind) === 'list';",
      "export const c = (none ?? (flag && kind)) === 'list';",
      "export const d = (console.log(text), none ?? kind) === 'list';",
      "export const e = (flag ? kind : text) === 'list';",
      "export const f = (maybe ?? text) === 'list';",
    ),
    ways: [LISTED, LISTED, OTHERS],
    refused: ['text', 'text', 'text', 'text', 'text', 'text'],
    at: [
      "(none ?? kind) === 'list'",
      "(none || kind) === 'list'",
      "(none ?? (flag && kind)) === 'list'",
      "(console.log(text), none ?? kind) === 'list'",
      "(flag ? kind : text) === 'list'",
      "(maybe ?? text) === 'list'",
    ],
  },
  {
    name: 'a member shown in a message',
    code: sample('export const a = `the kind ${kind} lists`;'),
  },
  {
    name: 'a member handed to a function that shows it',
    code: sample('const shown = (type: string) => `<${type}>`;', 'export const a = shown(kind);'),
  },
  {
    name: 'a method of its text that answers a text',
    code: sample('export const a = kind.toUpperCase();'),
  },
  {
    name: 'a limit: a member kept in a text variable and compared there',
    code: sample('const kept: string = kind;', "export const a = kept === 'effect';"),
  },
];

const PARTIAL: Case[] = [
  {
    name: 'a table that does not hold every member',
    code: sample('export const a = PART[kind] === 1;'),
    refused: ['partial'],
  },
  {
    name: 'a table keyed by a text',
    code: sample('declare const LOOSE: Record<string, number>;', 'export const a = LOOSE[kind];'),
    refused: ['partial'],
  },
  {
    name: 'a part of a table read by a key in a pattern',
    code: sample(
      'const { [kind]: first } = PART;',
      'let second: number | undefined;',
      '({ [kind]: second } = PART);',
      'export { first, second };',
    ),
    refused: ['partial', 'partial'],
    at: ['kind', 'kind'],
  },
  {
    name: 'a part of a table read by Reflect.get',
    code: sample('export const a: unknown = Reflect.get(PART, kind);'),
    refused: ['partial'],
  },
  {
    name: 'an entry of a part of a table changed by ??=, += or ++',
    code: sample(
      'declare const counts: Record<string, number>;',
      'PART[kind] ??= 1;',
      'counts[kind] += 1;',
      'counts[kind]++;',
    ),
    refused: ['partial', 'partial', 'partial'],
    at: ['PART[kind]', 'counts[kind]', 'counts[kind]'],
  },
  {
    name: 'a list of numbers as the index of an array',
    code: sample('declare const names: string[];', 'export const a = names[exitCode];'),
    refused: ['partial'],
  },
  { name: 'a table keyed by the list', code: sample('export const a = TABLE[kind];') },
  {
    name: 'a member written into a table',
    code: sample(
      'const seen: Partial<Record<Kind, true>> = {};',
      'seen[kind] = true;',
      'export const a = { seen, [kind]: true };',
    ),
  },
  {
    name: 'an entry of a part of a table taken out by delete',
    code: sample('delete PART[kind];'),
  },
  {
    name: 'a list of numbers as the index of a tuple that holds every index',
    code: sample(
      "const NAMES = ['done', 'broken', 'asked'] as const;",
      'export const a = NAMES[exitCode];',
    ),
  },
  {
    name: 'a member kept through a template as const, read in a table keyed by the list',
    code: sample('const word = `${kind}` as const;', 'export const a = TABLE[word];'),
  },
];

const WIDENED: Case[] = [
  {
    name: 'handed to a function that compares it as a text',
    code: sample(
      "const isEffect = (type: string) => type === 'effect';",
      'export const a = isEffect(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a constructor that compares it as a text',
    code: sample(
      "class Reader { readonly lists: boolean; constructor(type: string) { this.lists = type === 'list'; } }",
      'export const a = new Reader(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a method that compares it as a text',
    code: sample(
      "class Reader { lists(type: string) { switch (type) { case 'list': return true; default: return false; } } }",
      'export const a = new Reader().lists(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to an overloaded function whose implementation compares it as a text',
    code: sample(
      'function lists(type: string): boolean;',
      'function lists(type: string, again: boolean): boolean;',
      "function lists(type: string, again = false) { return type === 'list' || again; }",
      'export const a = lists(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a rest parameter whose function compares it as a text',
    code: sample(
      "const byIncludes = (...types: string[]) => types.includes('list');",
      "const byIndex = (...types: string[]) => types[0] === 'list';",
      "const bySome = (...types: string[]) => types.some(type => type === 'list');",
      "function byLoop(...types: string[]) { for (const type of types) if (type === 'list') return true; return false; }",
      'export const a = [byIncludes(kind), byIndex(kind), bySome(text, kind), byLoop(kind)];',
    ),
    refused: ['widened', 'widened', 'widened', 'widened'],
    at: ['kind', 'kind', 'kind', 'kind'],
  },
  {
    name: 'handed to a rest parameter whose function takes one entry by at and compares it',
    code: sample(
      "const byAt = (...types: string[]) => types.at(0) === 'list';",
      'export const a = byAt(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a rest parameter whose function joins the entries and compares the text',
    code: sample(
      "const byJoin = (...types: string[]) => types.join('') === 'list';",
      'export const a = byJoin(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'a member beside any text behind a conditional, handed to a function that compares it',
    code: sample(
      "const isEffect = (type: string) => type === 'effect';",
      'export const a = isEffect(flag ? kind : text);',
    ),
    refused: ['widened'],
    at: ['flag ? kind : text'],
  },
  {
    name: 'handed to a function that only counts its rest parameter',
    code: sample(
      'const counts = (...types: string[]) => types.length > 0;',
      'export const a = counts(kind);',
    ),
  },
  {
    name: 'a member handed to a rest parameter whose function compares the answer of push',
    code: sample(
      "const counts = (...types: string[]) => types.push('x') === 3;",
      'export const a = counts(kind);',
    ),
  },
  {
    name: 'a member handed to a class that writes no constructor',
    code: sample('class Box {}', 'export const a = new Box(kind);'),
  },
  {
    name: 'a callback behind then(undefined, () => kind)',
    code: sample(
      'declare const later: Promise<Kind>;',
      'export const a = later.then(undefined, () => kind);',
    ),
  },
  {
    name: 'handed to a rest parameter that is copied or cut first, then one entry compared',
    code: sample(
      "const byCopy = (...types: string[]) => [...types][0] === 'list';",
      "const byCut = (...types: string[]) => types.slice(1).at(0) === 'list';",
      'export const a = [byCopy(kind), byCut(text, kind)];',
    ),
    refused: ['widened', 'widened'],
    at: ['kind', 'kind'],
  },
  {
    name: 'handed to a parameter of a text or undefined that is compared',
    code: sample(
      "const isEffect = (type: string | undefined) => type === 'effect';",
      'export const a = isEffect(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a parameter of a text or undefined that is compared behind ??',
    code: sample(
      "const isEffect = (type?: string) => (type ?? '') === 'effect';",
      'export const a = isEffect(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a parameter of a text that is compared behind ||',
    code: sample(
      "const isEffect = (type: string) => (type || 'read') === 'effect';",
      'export const a = isEffect(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a parameter of unknown that is compared',
    code: sample(
      "const isEffect = (type: unknown) => type === 'effect';",
      'export const a = isEffect(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a type parameter with a text as its limit that is compared',
    code: sample(
      "const isEffect = <Text extends string>(type: Text) => type === 'effect';",
      'export const a = isEffect(kind);',
    ),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'handed to a function type of adx that takes a text, with no body to read',
    code: sample('export const a = (said: (type: string) => boolean) => said(kind);'),
    refused: ['widened'],
    at: ['kind'],
  },
  {
    name: 'a function that compares a text, handed over as a value where a member is taken',
    code: sample(
      "const isEffect = (type: string) => type === 'effect';",
      'export const a = [kind, other].filter(isEffect);',
    ),
    refused: ['widened'],
    at: ['isEffect'],
  },
  {
    name: 'a limit: a member handed on twice as a text',
    code: sample(
      "const inner = (type: string) => type === 'effect';",
      'const outer = (type: string) => inner(type);',
      'export const a = outer(kind);',
    ),
  },
  {
    name: 'a limit: a text made from a member, handed to a function of adx that compares it',
    code: sample(
      "const isEffect = (type: string) => type === 'effect';",
      'export const a = isEffect(kind.toLowerCase());',
    ),
  },
  {
    name: 'a limit: a member bound to a function that compares it as a text',
    code: sample(
      "const isEffect = (type: string) => type === 'effect';",
      'export const a = isEffect.bind(undefined, kind)();',
    ),
  },
  {
    name: 'a limit: a member in a tagged template of adx',
    code: sample(
      "const isEffect = (_: TemplateStringsArray, type: string) => type === 'effect';",
      'export const a = isEffect`${kind}`;',
    ),
  },
  {
    name: 'a limit: a text made from a member by a function handed over by its name, where the platform tests the answer',
    code: sample(
      'declare const codes: ExitCode[];',
      'const mark = (code: ExitCode) => code.toFixed();',
      'export const a = codes.filter(mark);',
    ),
  },
  {
    name: 'a limit: a member in a text field of an object, compared by the function that takes it',
    code: sample(
      "const isEffect = (one: { type: string }) => one.type === 'effect';",
      'export const a = isEffect({ type: kind });',
    ),
  },
];

const NARROWED: Case[] = [
  {
    name: 'a narrowed part as an argument',
    code: sample("const takes = (one: 'file' | 'link') => one;", partOf('return takes(entry);')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part returned',
    code: sample(
      "export const a = (entry: Entry): 'file' | 'link' | undefined => { switch (entry) { case 'file': case 'link': return entry; case 'directory': case 'other': return undefined; } };",
    ),
    refused: ['narrowed'],
  },
  {
    name: 'a narrowed part as a property written short',
    code: sample(
      "type At = { entry: 'file' | 'link' | undefined };",
      "export const a = (entry: Entry): At | undefined => { switch (entry) { case 'file': case 'link': return { entry }; case 'directory': case 'other': return undefined; } };",
    ),
    refused: ['narrowed'],
  },
  {
    name: 'a narrowed part as a property',
    code: sample(
      "type At = { entry: 'file' | 'link' | undefined };",
      'declare const found: { entry: Entry };',
      "export const a = (): At | undefined => { switch (found.entry) { case 'file': case 'link': return { entry: found.entry }; case 'directory': case 'other': return undefined; } };",
      'declare const entries: Entry[];',
      "export const b = (): At | undefined => { switch (found['entry']) { case 'file': case 'link': return { entry: found['entry'] }; case 'directory': case 'other': return undefined; } };",
      "export const c = (): At | undefined => { switch (entries[0]) { case 'file': case 'link': return { entry: entries[0] }; case 'directory': case 'other': case undefined: return undefined; } };",
    ),
    refused: ['narrowed', 'narrowed', 'narrowed'],
    at: ['found.entry', "found['entry']", 'entries[0]'],
  },
  {
    name: 'a narrowed part assigned to a variable with a type',
    code: sample(partOf("const kept: 'file' | 'link' = entry; return kept;")),
    refused: ['narrowed'],
  },
  {
    name: 'a narrowed part taken beside a member of the taker',
    code: sample(
      "type At = { entry: 'file' | 'link' | 'missing' };",
      "export const a = (entry: Entry): At | undefined => { switch (entry) { case 'file': case 'link': return { entry }; case 'directory': case 'other': return undefined; } };",
    ),
    refused: ['narrowed'],
  },
  {
    name: 'a part left by a predicate of the owner',
    code: sample(
      "declare const isRead: (one: Kind) => one is 'read';",
      "const takes = (one: 'list' | 'effect') => one;",
      'export const a = isRead(kind) ? undefined : takes(kind);',
    ),
    refused: ['narrowed'],
  },
  {
    name: 'a narrowed part assigned to a variable that stands already',
    code: sample("let kept: 'file' | 'link' | undefined;", partOf('kept = entry; return kept;')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part assigned to a property',
    code: sample(
      "declare const kept: { entry: 'file' | 'link' };",
      partOf('kept.entry = entry; return kept;'),
    ),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part as an element of an array',
    code: sample(partOf('return [entry];')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part yielded',
    code: sample(
      "export function* a(entry: Entry) { switch (entry) { case 'file': case 'link': yield entry; break; case 'directory': case 'other': break; } }",
    ),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part as the value of a class field',
    code: sample(
      "declare const stands: (one: Entry) => one is 'file' | 'link';",
      'export class Kept { declare static entry: Entry; readonly kept = stands(Kept.entry) ? Kept.entry : undefined; }',
    ),
    refused: ['narrowed'],
    at: ['Kept.entry'],
  },
  {
    name: 'a narrowed part as the default of a parameter',
    code: sample(partOf('return (kept = entry) => kept;')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part returned without a written type',
    code: sample(partOf('return entry;')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part kept in a variable without a type',
    code: sample(partOf('const kept = entry; return `${kept}`;')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part as a property of an object without a written type',
    code: sample(partOf('return { entry };')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part handed to a type parameter without a limit',
    code: sample(partOf('return new Set([entry]);')),
    refused: ['narrowed'],
    at: ['entry'],
  },
  {
    name: 'a narrowed part handed to a type parameter with the whole list as its limit',
    code: sample(
      'const shown = <Value extends Entry>(one: Value) => `<${one}>`;',
      partOf('return shown(entry);'),
    ),
  },
  {
    name: 'a part of the texts of a list beside another value, handed on',
    code: sample(
      "type Source = 'real' | 'served' | 'recorded' | { mock: string };",
      "declare const take: (source: 'real' | 'served') => void;",
      "export function a(source: Source) { switch (source) { case 'real': case 'served': return take(source); case 'recorded': return undefined; default: return source.mock; } }",
    ),
    refused: ['narrowed'],
    at: ['source'],
  },
  {
    name: 'the whole list handed on',
    code: sample('const takes = (one: Kind) => one;', 'export const a = takes(kind);'),
  },
  {
    name: 'one member handed on in a case of a switch',
    code: sample(
      "const lists = (one: 'list') => one;",
      "switch (kind) { case 'list': lists(kind); break; case 'read': break; case 'effect': break; }",
    ),
  },
  {
    name: 'a member written out in each case',
    code: sample(
      "type At = { entry: 'file' | 'link' | 'missing' };",
      'export const a = (entry: Entry | undefined): At | undefined => {',
      '  switch (entry) {',
      "    case 'file': return { entry: 'file' };",
      "    case 'link': return { entry: 'link' };",
      "    case undefined: return { entry: 'missing' };",
      "    case 'directory': return undefined;",
      "    case 'other': return undefined;",
      '  }',
      '};',
    ),
  },
  {
    name: 'an object narrowed by its kind and handed on',
    code: sample(
      "type Part = { kind: 'option'; name: string } | { kind: 'positional'; value: string } | { kind: 'end' };",
      'declare const given: Part;',
      "const named = (one: { kind: 'option'; name: string } | { kind: 'end' }) => one;",
      "switch (given.kind) { case 'option': named(given); break; case 'end': named(given); break; case 'positional': break; }",
    ),
  },
  {
    name: 'a part handed on where a text is taken',
    code: sample('const shown = (one: string) => `<${one}>`;', partOf('return shown(entry);')),
  },
  {
    name: 'a limit: a part of a list written by hand and fed by members written out',
    code: sample(
      "const answered = (code: 'PLANNED' | 'APPLIED') => code;",
      "declare const code: 'OK' | 'PLANNED' | 'APPLIED';",
      "export const a = [answered('PLANNED'), code];",
    ),
  },
];

const STOCK: Case[] = [
  {
    name: 'a member left out',
    code: sample(switched('kind', "case 'list': return 1; case 'read': return 2;")),
    refused: ['switchIsNotExhaustive'],
  },
  {
    name: 'a member left to default',
    code: sample(switched('kind', "case 'list': return 1; default: return 0;")),
    refused: ['switchIsNotExhaustive'],
  },
  {
    name: 'a third text beside another value left to the default',
    code: sample(
      "declare const wider: Way | 'recorded';",
      switched('wider', "case 'real': return '1'; case 'served': return '2'; default: return '0';"),
    ),
    refused: ['switchIsNotExhaustive'],
  },
  {
    name: 'a default beside every member of a list of adx',
    code: sample(switched('kind', `${everyKind} default: return 0;`)),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  {
    name: 'a default beside every member of a list of adx an answer of a library holds',
    code: sample(
      'declare const kindOf: () => Kind;',
      'const held = Object.freeze({ kind: kindOf() });',
      switched('held.kind', `${everyKind} default: return 0;`),
    ),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  {
    name: 'a default beside both members of a list of two',
    code: sample(
      switched('side', "case 'caller': return 1; case 'tool': return 2; default: return 0;"),
    ),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  {
    name: 'a default beside true and false',
    code: sample(switched('flag', 'case true: return 1; case false: return 2; default: return 0;')),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  {
    name: 'a member kept through a template as const, in a switch that names every member, with a default',
    code: sample(
      'const word = `${kind}` as const;',
      switched('word', `${everyKind} default: return 0;`),
    ),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  {
    name: "a library's list read in a switch that names every member, with a default",
    code: sample(
      switched(
        'token.type',
        "case 'Word': return 1; case 'Assignment': return 2; case 'Redirect': return 3; default: return 0;",
      ),
    ),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  {
    name: "a library's list of two in a switch that names both, with a default",
    code: sample(
      switched('token.side', "case 'left': return 1; case 'right': return 2; default: return 0;"),
    ),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  {
    name: 'a switch over typeof that names every word, with a default',
    code: sample(switched('typeof part', `${everyWord} default: return 0;`)),
    refused: ['dangerousDefaultCase'],
    at: ['default: return 0;'],
  },
  { name: 'every member named, no default', code: sample(switched('kind', everyKind)) },
  {
    name: 'two members share one answer',
    code: sample(switched('kind', "case 'list': case 'read': return 1; case 'effect': return 3;")),
  },
  {
    name: 'a text that is no list, with a default',
    code: sample(switched('text', "case 'a': return 1; default: return 0;")),
  },
  {
    name: 'two texts beside another value: both named, a default for the other',
    code: sample(
      switched(
        'way',
        "case 'real': return '1'; case 'served': return '2'; default: return way.mock;",
      ),
    ),
  },
].map(one => ({ ...one, rule: SWITCH }));

const CASES = [...COMPARED, ...SUBSET, ...TEXT, ...PARTIAL, ...WIDENED, ...NARROWED, ...STOCK];

for (const { name, code, refused, at, ways, says, rule = 'adx/closedlist' } of CASES) {
  const verb = refused === undefined ? 'lets through' : 'refuses';
  test(`${rule.split('/')[1]} ${verb} ${name}`, async () => {
    const forms = await messageIdsOf(rule, code, USE);
    for (const form of forms)
      assert.deepEqual(form.messageIds, refused ?? [], `the form ${form.form}:\n${form.code}`);
    if (at !== undefined) assert.deepEqual(forms[0]?.at, at);
    if (says !== undefined) assert.deepEqual(forms[0]?.says, says);
    for (const form of forms)
      for (const [i, sentence] of form.says.entries()) {
        const way = ways?.[i] ?? WAYS.get(form.messageIds[i] ?? '');
        if (way !== undefined) assert.equal(sentence.slice(-way.length), way);
      }
  });
}
