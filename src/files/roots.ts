/**
 * Roots: the folders a tool may use, and where each one lies.
 *
 * envDir, marker, cwd: a folder the person can move, the nearest folder up that holds a file, and
 * the working directory.
 * Place, placeOf: where a root lies, as the call reads it.
 * root: a root under its name, with what it holds.
 * doesOf, shownPlace: what a root holds, and where it lies by default, as `schema` shows them.
 * isReadOnly, readOnlyIssue: whether a root only reads, and the issue of a `readOnly` that is no
 * boolean (decision 96).
 * rootOptions: each root of a tool by its name, with the variable that moves it, if any.
 * followsCwd: whether a root lies where the working directory is.
 *
 * Nothing is checked when a root is made: a tool makes its roots when its files load, and the
 * call finds each folder. A root answers files at once and reads them only when they are used.
 *
 * @example const home = root('home', envDir('HELLO_HOME'), { does: 'holds the friends' });
 * @example const files = root('files', envDir('ORIKO_FILES', '~'), { does, readOnly: true });
 */
import { shown } from '@honeyglass/utils/ts';
import { declaration, refusedWith, UNKNOWN_STATE } from '../core/index.ts';
import type { Issue } from '../core/index.ts';
import type { File, Root, RootOption, RootSource } from '../core/index.ts';
import { handle, listed } from './handle.ts';
import { wordOf } from './words.ts';

/** `location` is the folder as the author writes it, absolute or with `~`. */
export type Place =
  | { kind: 'env'; variable: string; location: string | undefined }
  | { kind: 'marker'; file: string }
  | { kind: 'cwd' };

const places = new WeakMap<object, Place>();

/**
 * A folder the person can move with a variable. Without a location, the folder is `~/.<tool name>`,
 * such as `~/.hello`; a second argument sets a location of its own.
 */
export function envDir(variable: string, location?: string): RootSource {
  return made({ kind: 'env', variable, location });
}

export function marker(file: string): RootSource {
  return made({ kind: 'marker', file });
}

export const cwd: RootSource = made({ kind: 'cwd' });

function made(place: Place): RootSource {
  const source = {};
  places.set(source, place);
  return source;
}

const roots = new WeakMap<object, Place>();
const texts = new WeakMap<object, unknown>();
const reads = new WeakMap<object, unknown>();

/** The values of `readOnly` that let a root take a write. */
const WRITES: readonly unknown[] = [undefined, false];

/**
 * A root from `envDir` also takes an option named after the root, such as `--home`, which wins
 * over the variable. The option cannot be switched off. `does` and `readOnly` are kept as they
 * came: the start checks refuse a root without `does` (decision 97), and a `readOnly` that is no
 * boolean (decision 96).
 */
export function root<N extends string>(
  name: N,
  from: RootSource,
  options: { does: string; readOnly?: boolean },
): Root & { readonly name: N } {
  const made = new Folder(name);
  // A source no function of adx made has no place; the call refuses it when the root is used.
  const place = places.get(from);
  if (place !== undefined) roots.set(made, place);
  texts.set(made, options?.does);
  reads.set(made, options?.readOnly);
  return made;
}

/**
 * An allow-list: a root takes a write only when `readOnly` is left out or `false`. Any other
 * value only reads, and the start checks refuse one that is no boolean.
 *
 * @returns whether adx stages no write into the root
 */
export const isReadOnly = (root: Root) => WRITES.includes(reads.get(root)) === false;

/** @returns the DECLARATION of a root whose `readOnly` is neither absent nor a boolean */
export function readOnlyIssue(root: Root): Issue | undefined {
  const value = reads.get(root);
  if (value === undefined || typeof value === 'boolean') return undefined;
  return declaration.issue(`the root ${root.name} has a readOnly that is no boolean`);
}

/** @returns what the root holds, or undefined for a root made without it or not by adx */
export const doesOf = (root: Root) => wordOf(texts.get(root));

/**
 * `schema` answers the same in every folder, so it shows the place no variable or option moved
 * (decision 97); a marker and cwd have no fixed folder, so they are said in words.
 *
 * @param root - a root of the tool
 * @param tool - the name of the tool, for the default folder `~/.<tool>`
 * @returns where the root lies by default, or undefined for a root adx did not make
 */
export function shownPlace(root: Root, tool: string) {
  const place = placeOf(root);
  if (place?.kind === 'env') return place.location ?? `~/.${tool}`;
  if (place?.kind === 'marker') {
    return `the nearest folder from the working directory up that holds ${place.file}`;
  }
  return place?.kind === 'cwd' ? 'the working directory' : undefined;
}

/**
 * A root from envDir takes an option of its name, which wins over its variable.
 *
 * @param roots - the roots of a tool
 * @returns each root by its name, with its variable when it is a root from envDir
 */
export const rootOptions = (roots: readonly Root[]) =>
  roots.map((root): RootOption => {
    const place = placeOf(root);
    return place?.kind === 'env'
      ? { name: root.name, variable: place.variable }
      : { name: root.name };
  });

/** @returns where the root lies, or undefined for a value adx did not make */
export const placeOf = (value: object) => roots.get(value);

/** @returns whether the root lies where the working directory is: a marker and cwd */
export const followsCwd = (root: Root) => {
  const kind = placeOf(root)?.kind;
  return kind === 'marker' || kind === 'cwd';
};

/**
 * A field is a word, and a root is one that root() made; anything else names no place.
 *
 * @param of - what the options belong to, as the DECLARATION names it
 * @param root - the root of the file or the list
 * @param options - `at` and `as` as the author gave them
 * @returns the place and the word
 * @throws a bug refusal, DECLARATION, when either is missing
 */
function named(of: string, root: Root, options: { at: unknown; as: unknown } | undefined) {
  const at = options?.at;
  const as = wordOf(options?.as);
  const field = wordOf(at);
  const place = field === undefined ? (at instanceof Folder ? at : undefined) : ([field] as const);
  if (place !== undefined && as !== undefined) return { at: place, as };
  const lacks = [place === undefined ? 'at' : [], as === undefined ? 'as' : []]
    .flat()
    .join(' and ');
  const issue = declaration.issue(`${of} of the root ${root.name} has no ${lacks}`);
  throw refusedWith([issue], UNKNOWN_STATE);
}

class Folder<N extends string = string> implements Root {
  readonly name: N;

  constructor(name: N) {
    this.name = name;
  }

  /** @throws a bug refusal, DECLARATION, for a file without its place or its word (decision 93) */
  file(rel: string, options: { at: string | Root; as: string }): File {
    return handle(this, rel, 'plain', named(`the file ${shown(rel)}`, this, options));
  }

  /** @throws a bug refusal, DECLARATION, for a list without its place or its word (decision 93) */
  async list(
    folder: string,
    suffix: string,
    options: { at: string | Root; as: string },
  ): Promise<(File & { stem: string })[]> {
    return listed(this, folder, suffix, named(`the list ${shown(folder)}`, this, options));
  }
}
