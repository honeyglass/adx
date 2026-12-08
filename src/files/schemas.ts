/**
 * The field schemas adx gives: paths inside a root, a safe name, and text with line breaks.
 *
 * dir, inFile, outFile: a path the caller writes, which a handler gets as a Dir or a File; an
 * inFile with `remote` takes an address too, which a handler gets as a RemoteFile.
 * Roots: the root of a field, or its roots in their order.
 * isUnnamed, writtenRoot, rootsOf, remoteOf: a path field made without its label, the root of a
 * file to write, the roots of any path field, and the remote of an inFile.
 * id: a name of letters, digits, `-` and `_`, safe in a path and in a URL.
 * multiline: a string that may hold line breaks and tabs, and no other control character.
 *
 * This is the one file of files/ that calls Zod. A path schema checks nothing itself: it only
 * makes the handle, and the call checks its path against the disk before plan or run, so the
 * check stands where the file is. The handle names an absolute path inside its root relative to
 * the root, so one path is named one way.
 *
 * @example const NoteIn = z.object({ file: outFile(home, { label: 'note' }), text: multiline() });
 */
import { z } from 'zod';
import { ID, MULTILINE, shownAs } from '../core/index.ts';
import type { Dir, File, RemoteFile, Remote, Root } from '../core/index.ts';
import { handle, tree } from './handle.ts';
import type { Named } from './handle.ts';
import { absoluteIn, rootIn } from './paths.ts';
import { RemoteHandle } from './remotefile.ts';
import { wordOf } from './words.ts';

/**
 * The root of a field, or its roots in their order: a relative path counts from the first one.
 * `Root` stands with its argument written out: with the argument left to its default, the
 * compiler takes this alias for another type than the same union written in place.
 */
export type Roots = Root<boolean> | readonly [Root<boolean>, ...Root<boolean>[]];

/**
 * The transform of each path schema made without its label, which the start checks refuse. A
 * clone Zod makes of a schema, by `.describe()`, `.refine()` or `.meta()`, keeps the same
 * transform on the out side of its pipe, so the mark holds for every form of the field.
 */
const unnamed = new WeakSet<object>();

/**
 * The transform of each path field, by its roots, whether it is a file to write, and the remote
 * of an inFile that takes an address, for the start checks: an outFile of a root that only reads,
 * and a root or a remote the tool does not list.
 */
const fields = new WeakMap<
  object,
  { roots: readonly Root[]; writes: boolean; remote?: Remote<true> }
>();

/**
 * A scheme, by RFC 3986, section 3.1, with the `//` of an authority after its colon: a value of
 * that form is an address, so a file whose name holds a colon, such as `a:b.txt`, stays a file.
 */
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;

/** A walked entry stands at the field of the directory, its message naming it by its path alone. */
export function dir(roots: Roots, options: { label: string }): z.ZodType<Dir, string> {
  const label = wordOf(options?.label);
  const all = listOf(roots);
  return path(
    label,
    rel => placed(all, rel, (root, given, named) => tree(root, given, { label, ...named })),
    {
      roots: all,
      writes: false,
    },
  );
}

/**
 * With `remote`, a value with a scheme and `//` is an address the remote reads, and any other
 * value a file under the roots, as without it. Which address it may be, the call checks before
 * the handler, and each read again where it sends.
 */
export function inFile(
  roots: Roots,
  options: { label: string; remote?: undefined },
): z.ZodType<File, string>;
export function inFile(
  roots: Roots,
  options: { label: string; remote: Remote<true> },
): z.ZodType<File | RemoteFile, string>;
export function inFile(
  roots: Roots,
  options: { label: string; remote?: Remote<true> },
): z.ZodType<File | RemoteFile, string> {
  const label = wordOf(options?.label);
  const remote = options?.remote;
  const all = listOf(roots);
  const file = (rel: string) =>
    placed(all, rel, (root, given, named) => handle(root, given, 'in', { label, ...named }));
  if (remote === undefined) return path(label, file, { roots: all, writes: false });
  return path(label, rel => (SCHEME.test(rel) ? new RemoteHandle(remote, rel, label) : file(rel)), {
    roots: all,
    writes: false,
    remote,
  });
}

export function outFile(root: Root, options: { label: string }): z.ZodType<File, string> {
  const label = wordOf(options?.label);
  return path(label, rel => handle(root, rel, 'out', { label }), { roots: [root], writes: true });
}

const listOf = (roots: Roots): readonly [Root, ...Root[]] => (isList(roots) ? roots : [roots]);

const isList = (roots: Roots): roots is readonly [Root, ...Root[]] => Array.isArray(roots);

/**
 * A field of one root takes the path as it is. One of several takes it in the root it lies in:
 * the handler's `path` is relative to that root, and a step names the path from `/`, so it holds
 * from any working directory. Where adx walks another form than the caller typed, a `..` joined
 * to a directory, the typed one names it, so no message holds a directory the caller did not type. A
 * path in none stays with the first root, named as written. A `..` out of a first root with no
 * directory goes there in an absolute form, so its use answers the refusal of that root, as a path
 * inside it does.
 */
function placed<T extends File | Dir>(
  roots: readonly [Root, ...Root[]],
  rel: string,
  made: (root: Root, given: string, named: Pick<Named, 'typed'>) => T,
): T {
  const [first] = roots;
  if (roots.length === 1) return made(first, rel, {});
  const at = rootIn(roots, rel);
  if (at === undefined) return made(first, rel, {});
  if (at === 'unplaced') return made(first, `/${rel}`, { typed: rel });
  const value = made(at.root, at.path, at.path === rel ? {} : { typed: rel });
  const absolute = absoluteIn(at.root, value.path);
  if (absolute !== undefined) shownAs(value, absolute);
  return value;
}

/** @returns whether the schema is the transform of a path field made without its label */
export const isUnnamed = (schema: object) => unnamed.has(schema);

/** @returns the root an outFile writes into, for the transform of one, else undefined */
export const writtenRoot = (schema: object) => {
  const field = fields.get(schema);
  return field?.writes === true ? field.roots[0] : undefined;
};

/** @returns the roots of a path field, for the transform of one, else none */
export const rootsOf = (schema: object) => fields.get(schema)?.roots ?? [];

/** @returns the remote of an inFile that takes an address, for the transform of one, else undefined */
export const remoteOf = (schema: object) => fields.get(schema)?.remote;

function path<T>(
  label: string | undefined,
  made: (rel: string) => T,
  field: { roots: readonly Root[]; writes: boolean; remote?: Remote<true> },
) {
  const transform = z.transform(made);
  if (label === undefined) unnamed.add(transform);
  fields.set(transform, field);
  return z.string().pipe(transform);
}

export function id() {
  return z.string().check(ID);
}

/** A string that may hold line breaks; a plain z.string() takes one line. */
export function multiline() {
  return z.string().check(MULTILINE);
}
