import { shown } from '@honeyglass/utils/ts';
import {
  actionOfIssue,
  asBug,
  declaration,
  factsOf,
  linkedDir,
  refusedWith,
  systemRefused,
  UNKNOWN_STATE,
  withoutUser,
} from '#core';
import type { Disk, Issue } from '#core';
import type { File, LinkedDir, Root, RootOption, RootSource } from '#core';
import { directoryAt, handle, listed } from './handle.ts';
import { wordOf } from './words.ts';
import { SHIPPED_HINT, WRITABLE } from './limits.ts';

export type Place =
  | { kind: 'env'; variable: string; location: string | undefined }
  | { kind: 'marker'; file: string }
  | { kind: 'cwd' }
  | { kind: 'fixed'; path: string | URL };

const places = new WeakMap<object, Place>();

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

export function root<RootName extends string, const ReadOnly extends boolean = false>(
  name: RootName,
  from: RootSource,
  options: { description: string; readOnly?: ReadOnly },
): Root<ReadOnly> & { readonly name: RootName };
export function root<RootName extends string>(
  name: RootName,
  from: string | URL,
  options: { description: string; readOnly: true },
): Root<true> & { readonly name: RootName };
export function root<RootName extends string>(
  name: RootName,
  from: RootSource | string | URL,
  options: { description: string; readOnly?: boolean },
): Root & { readonly name: RootName } {
  const made = new Directory(name);
  // A copy, so no later change of the author's object, nor a subclass, moves the root.
  const kept = from instanceof URL ? new URL(from.href) : from;
  const place: Place | undefined =
    typeof kept === 'string' || kept instanceof URL
      ? { kind: 'fixed', path: kept }
      : places.get(kept);
  if (place !== undefined) roots.set(made, place);
  texts.set(made, options?.description);
  reads.set(made, options?.readOnly);
  return made;
}

export const isReadOnly = (root: Root) => WRITABLE.includes(reads.get(root)) === false;

export function readOnlyIssue(root: Root): Issue | undefined {
  const value = reads.get(root);
  if (value === undefined || typeof value === 'boolean') return undefined;
  return declaration.issue(`the root ${root.name} has a readOnly that is no boolean`);
}

export function fixedIssue(root: Root, disk: Disk): Issue | undefined {
  const place = placeOf(root);
  if (place?.kind !== 'fixed') return undefined;
  const path = fixedPathOf(root, place.path, disk);
  if (typeof path !== 'string') return path;
  if (reads.get(root) === true) return undefined;
  return declaration.issue(
    `the root ${root.name} lies at a fixed path, which only a root with readOnly: true takes`,
  );
}

export function fixedPathOf(root: Root, from: string | URL, disk: Disk): string | Issue {
  if (from instanceof URL) {
    const path = disk.fileURLToPath(from);
    if (path !== undefined) return fixedPathOf(root, path, disk);
    const message = `the root ${root.name} lies at ${shown(withoutUser(from))}, a URL that names no path`;
    return declaration.issue(message);
  }
  if (from.startsWith('/') && from.includes('\0') === false) return from;
  return declaration.issue(`the root ${root.name} lies at ${shown(from)}, no absolute path`);
}

// A definition, from POSIX: NUL ends every path.
export function markerIssue(root: Root): Issue | undefined {
  const place = placeOf(root);
  if (place?.kind !== 'marker' || place.file.includes('\0') === false) return undefined;
  return declaration.issue(`the root ${root.name} looks for ${shown(place.file)}, no file name`);
}

// A definition, from POSIX: NUL ends every path.
export function locationIssue(root: Root): Issue | undefined {
  const place = placeOf(root);
  if (place?.kind !== 'env' || place.location?.includes('\0') !== true) return undefined;
  return declaration.issue(`the root ${root.name} lies at ${shown(place.location)}, no path`);
}

export const descriptionOf = (root: Root) => wordOf(texts.get(root));

export function shownLocation(root: Root, tool: string) {
  const place = placeOf(root);
  if (place?.kind === 'env') return place.location ?? `~/.${tool}`;
  if (place?.kind === 'marker') {
    return `the nearest directory from the working directory up that holds ${place.file}`;
  }
  return place?.kind === 'cwd' ? 'the working directory' : undefined;
}

export const rootOptions = (roots: readonly Root[]) =>
  roots.map((root): RootOption => {
    const place = placeOf(root);
    return place?.kind === 'env'
      ? { name: root.name, variable: place.variable }
      : { name: root.name };
  });

export const placeOf = (value: object) => roots.get(value);

const SYSTEM_REFUSED = factsOf(systemRefused).code;

export function shippedIssue(root: Root, issue: Issue) {
  const kept = placeOf(root)?.kind !== 'fixed' || issue.code === SYSTEM_REFUSED;
  if (kept || actionOfIssue(issue) === 'bug') return issue;
  return asBug(issue, SHIPPED_HINT);
}

export const followsCwd = (root: Root) => {
  const kind = placeOf(root)?.kind;
  return kind === 'marker' || kind === 'cwd';
};

function named(of: string, root: Root, options: { at?: unknown; label: unknown } | undefined) {
  const given = options?.at;
  const at = given === undefined ? root : given;
  const label = wordOf(options?.label);
  const field = wordOf(at);
  const place =
    field === undefined ? (at instanceof Directory ? at : undefined) : ([field] as const);
  if (place !== undefined && label !== undefined) return { at: place, label };
  const wrong = [
    place === undefined ? 'an at that names no field or root' : [],
    label === undefined ? 'no label' : [],
  ]
    .flat()
    .join(', and ');
  const issue = declaration.issue(`${of} of the root ${root.name} has ${wrong}`);
  throw refusedWith([issue], UNKNOWN_STATE);
}

class Directory<RootName extends string = string> implements Root {
  readonly name: RootName;

  constructor(name: RootName) {
    this.name = name;
  }

  file(path: string, options: { at?: string | Root; label: string }): File {
    return handle(this, path, 'plain', named(`the file ${shown(path)}`, this, options));
  }

  async list(
    dir: string,
    suffix: string,
    options: { at?: string | Root; label: string },
  ): Promise<(File & { stem: string })[]> {
    return listed(this, dir, suffix, named(`the list ${shown(dir)}`, this, options));
  }

  dir(path: string): LinkedDir {
    return linkedDir({
      readOnly: () => isReadOnly(this),
      ofProgram: false,
      directory: () => directoryAt(this, path),
    });
  }
}
