/**
 * What a declared program is, as adx reads it from what the tool gave.
 *
 * Given, Declared, made, declaredOf, isProgram: the parts a tool may give, what a program is,
 * the table that keeps it beside the program, and whether a value is one.
 * setupIssuesOf: what the tool declared of a program that no call can fix, checked at every
 * start and at every run.
 * shownOf: the name, the words, the paths and the limits of a program, as `schema` lists them.
 *
 * Nothing is checked when a program is made: a tool makes it when its files load. Every part is
 * required and kept as given, so the checks say what is missing. A path is taken only when it is
 * absolute: adx looks at the places the tool names, in order, and nowhere else, so a bare name,
 * which a shell would look up in PATH, is refused.
 *
 * @example const [wrong] = setupIssuesOf(soffice);
 */
import { codesMade, declaration, nameIssue } from '../core/index.ts';
import type { Code, Issue, Program } from '../core/index.ts';

/** Every part a tool gives, read as given, so the start refuses one that is missing or wrong. */
export type Given = {
  [K in 'label' | 'paths' | 'timeout' | 'bytes' | 'codes']?: unknown;
};

/** `timeout` and `bytes` are 0 and the codes undefined for a part the start refuses. */
export type Declared = {
  name: string;
  label: string;
  paths: readonly string[];
  timeout: number;
  bytes: number;
  codes: { [K in 'missing' | 'failed' | 'timeout']: Code | undefined };
  given: Given;
};

const programs = new WeakMap<object, Declared>();

/** Keeps what a program is beside it, so the program has the members its declaration names. */
export function made(program: object, name: string, given: Given) {
  programs.set(program, {
    name,
    label: isWord(given.label) ? given.label : name,
    paths: isList(given.paths) ? given.paths.filter(isPath) : [],
    timeout: isCount(given.timeout) ? given.timeout : 0,
    bytes: isCount(given.bytes) ? given.bytes : 0,
    codes: codesOf(isRecord(given.codes) ? given.codes : {}),
    given,
  });
}

/** @returns whether program() made the value */
export const isProgram = (value: object): value is Program => programs.has(value);

/** @returns what the program is, or undefined for a value program() did not make */
export const declaredOf = (program: object) => programs.get(program);

/**
 * @param program - a program the tool lists, or runs
 * @returns one DECLARATION issue per part that is missing or has not its form
 */
export function setupIssuesOf(program: object): Issue[] {
  const declared = programs.get(program);
  if (declared === undefined) {
    return [declaration.issue('a program of the tool was not made by program()')];
  }
  const { name, given, codes } = declared;
  const named = nameIssue('program', name);
  return [
    ...(named === undefined ? [] : [named]),
    ...(isWord(given.label) ? [] : [`${name} has no label, the words a message names it by`]).map(
      said,
    ),
    ...pathIssues(name, given.paths),
    ...(['timeout', 'bytes'] as const)
      .filter(key => isCount(given[key]) === false)
      .map(key => said(`${name} has ${key} ${saidOf(given[key])}, no whole number from 1 on`)),
    ...(['missing', 'failed', 'timeout'] as const)
      .filter(key => codes[key] === undefined)
      .map(key => said(`${name} has a codes.${key} that is no code made by code()`)),
  ];
}

/** @returns what `schema` lists of the program */
export const shownOf = ({ name, label, paths, timeout, bytes }: Declared) => ({
  program: name,
  label,
  paths,
  timeout,
  bytes,
});

// An allow-list: a list of at least one path, each POSIX's pathname that begins with a slash and
// holds no NUL, so the system looks nothing up.
function pathIssues(name: string, paths: unknown) {
  if (isList(paths) === false || paths.length === 0) {
    return [said(`${name} has no paths, the places adx looks for the program at`)];
  }
  return paths
    .filter(path => isPath(path) === false)
    .map(path => said(`${name} has the path ${saidOf(path)}, no absolute path`));
}

const said = (message: string) => declaration.issue(message);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isList = (value: unknown): value is readonly unknown[] => Array.isArray(value);

const isPath = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('/') && value.includes('\0') === false;

const isWord = (value: unknown): value is string => typeof value === 'string' && value !== '';

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;

// A code is one that code() made: the one registry of the process knows each.
const codeOf = (value: unknown) => codesMade().find(made => made === value);

const codesOf = (given: Record<string, unknown>) => ({
  missing: codeOf(given.missing),
  failed: codeOf(given.failed),
  timeout: codeOf(given.timeout),
});

const saidOf = (value: unknown) =>
  typeof value === 'number' || typeof value === 'string'
    ? JSON.stringify(value)
    : `a ${typeof value}`;
