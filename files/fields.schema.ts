import { z } from 'zod';
import { ID, MULTILINE, shownAs } from '#core';
import type { Dir, File, RemoteFile, Remote, Root } from '#core';
import { handle, tree } from './handle.ts';
import type { Named } from './handle.ts';
import { absoluteIn, rootIn } from './paths.ts';
import { RemoteHandle } from './remotefile.ts';
import { wordOf } from './words.ts';
import { SCHEME } from './limits.ts';

export type Roots = Root<boolean> | readonly [Root<boolean>, ...Root<boolean>[]];

const unnamed = new WeakSet<object>();

const fields = new WeakMap<
  object,
  { roots: readonly Root[]; writes: boolean; remote?: Remote<true> }
>();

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

function placed<Returned extends File | Dir>(
  roots: readonly [Root, ...Root[]],
  rel: string,
  made: (root: Root, given: string, named: Pick<Named, 'typed'>) => Returned,
): Returned {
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

export const isUnnamed = (schema: object) => unnamed.has(schema);

export const writtenRoot = (schema: object) => {
  const field = fields.get(schema);
  return field?.writes === true ? field.roots[0] : undefined;
};

export const rootsOf = (schema: object) => fields.get(schema)?.roots ?? [];

export const remoteOf = (schema: object) => fields.get(schema)?.remote;

function path<Returned>(
  label: string | undefined,
  made: (rel: string) => Returned,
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

export function multiline() {
  return z.string().check(MULTILINE);
}
