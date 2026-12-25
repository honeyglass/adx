import { shown, trySync$ } from '@honeyglass/utils/ts';
import {
  aboutFile,
  declaration,
  issueAnswer,
  NOTHING_CHANGED,
  Refused,
  refusedOf,
  refusedWith,
  withHint,
} from '#core';
import type { File, FileWriter, Issue, Path, Step, Writer, Written } from '#core';
import { changesOf } from './staging.changes.ts';
import { Handle, readBytes, textOf, Tree } from './handle.ts';
import { CHANGES_BYTES, FILE_MODE, DIRECTORY_MODE } from './limits.ts';
import { located } from './located.ts';
import { kindIssue, openedOrThrown, readOrThrown, target } from './paths.ts';
import { RemoteHandle } from './remotefile.ts';
import { isReadOnly } from './roots.ts';
import type { Target } from './paths.ts';
import { alreadyExists } from './issues.ts';

export type Replace = {
  replace: false | 'always' | undefined;
  replacing: boolean;
  retry: () => Step;
};

type Staged = {
  file: Handle;
  rel: string;
  path: string;
  directories: readonly string[];
  bytes: Uint8Array;
  mode: number;
};

export const staging = (call: Replace): Writer => new Staging(call);

class Staging implements Writer {
  writes = 0;
  readonly files: FileWriter;
  readonly #call: Replace;
  readonly #staged: Staged[] = [];
  readonly #temps: string[] = [];
  readonly #paths = new Set<string>();
  #committed = false;

  constructor(call: Replace) {
    this.#call = call;
    this.files = {
      write: (file, data, options) => this.#atField(file, () => this.#write(file, data, options)),
      update: async (file, limit, change) =>
        this.#atField(file, () => this.#update(file, limit, change)),
    };
  }

  get staged() {
    return this.#staged.length;
  }

  written() {
    return this.#committed ? this.#staged.map(staged => staged.rel) : [];
  }

  async paths(input: unknown) {
    const issues: Issue[] = [];
    for (const [value, path] of handlesIn(input, [])) {
      value.place(path);
      issues.push(...checkedIssues(value, path));
    }
    return distinct(issues);
  }

  async commit() {
    const made: string[] = [];
    const failed = (file: Handle, error: unknown) => {
      const left = [...removed(this.#temps), ...unmade(made)];
      return file.placed(
        refusedOf(error, `${NOTHING_CHANGED} ${leftText(left, this.#temps.length)}`),
      );
    };
    const { disk } = located();
    for (const staged of this.#staged) {
      for (const directory of staged.directories) {
        const making = trySync$(() => {
          if (disk.entry(directory) === 'directory') return false;
          disk.makeDirectory(directory, DIRECTORY_MODE);
          return true;
        });
        if (making.error !== null) throw failed(staged.file, making.error);
        if (making.data) made.push(directory);
      }
    }
    for (const staged of this.#staged) {
      const temp = trySync$(() => disk.stage(staged.path, staged.bytes, staged.mode));
      if (temp.error !== null) {
        this.#temps.push('');
        throw failed(staged.file, temp.error);
      }
      this.#temps.push(temp.data);
    }
    for (const [i, staged] of this.#staged.entries()) {
      const temp = this.#temps[i] ?? '';
      const moved = trySync$(() => disk.move(temp, staged.path));
      if (moved.error === null) continue;
      if (i === 0) throw failed(staged.file, moved.error);
      const rest = this.#temps.slice(i);
      const left = leftText(removed(rest), rest.length);
      throw staged.file.placed(refusedOf(moved.error, `${movedText(this.#staged, i)} ${left}`));
    }
    this.#committed = true;
  }

  #write(file: File, data: string | Uint8Array, options: { mode?: number } = {}): Written {
    const at = handleOf(file);
    const to = this.#once(openedOrThrown(target(at.root, at.path, at.name, at.chosen)));
    const { disk } = located();
    const bytes = typeof data === 'string' ? disk.encode(data) : data;
    const written = { file: to.rel, bytes: bytes.length };
    this.writes += 1;
    if (to.entry === 'file' && readOrThrown(() => sameAsFile(to.path, bytes))) {
      return { ...written, replaces: false, unchanged: true };
    }
    if (to.entry === undefined) {
      this.#staged.push({ ...to, file: at, bytes, mode: options.mode ?? FILE_MODE });
      return { ...written, replaces: false };
    }
    if (this.#mayReplace() === false) throw this.#taken(at.name, to.rel, to.entry);
    const mode =
      options.mode ?? (to.entry === 'file' ? readOrThrown(() => disk.mode(to.path)) : FILE_MODE);
    this.#staged.push({ ...to, file: at, bytes, mode });
    const before = to.entry === 'file' ? readOrThrown(() => changedText(to.path)) : undefined;
    const changes = changesOf(before, disk.decode(bytes), to.rel);
    return { ...written, replaces: true, changes };
  }

  #update(file: File, limit: number, change: (old: string) => string): Written {
    const at = handleOf(file);
    const old = readBytes(at, limit);
    const text = textOf(at, old);
    const changed = trySync$(() => change(text));
    if (changed.error !== null) throw aboutFile(changed.error, { label: at.label, path: at.path });
    const next = changed.data;
    const { disk } = located();
    const bytes = disk.encode(next);
    const to = this.#once(openedOrThrown(target(at.root, at.path, at.name, at.chosen)));
    const written = { file: to.rel, bytes: bytes.length };
    if (sameBytes(old, bytes)) return { ...written, replaces: false, unchanged: true };
    const mode = to.entry === 'file' ? readOrThrown(() => disk.mode(to.path)) : FILE_MODE;
    this.#staged.push({ ...to, file: at, bytes, mode });
    return { ...written, replaces: true, changes: changesOf(text, next, to.rel) };
  }

  #once(to: Target) {
    const place = identityOf(to);
    if (this.#paths.has(place) === false) {
      this.#paths.add(place);
      return to;
    }
    const issue = declaration.issue(`the plan writes ${shown(to.rel)} twice`);
    throw refusedWith([issue], NOTHING_CHANGED);
  }

  #mayReplace() {
    const { replace, replacing } = this.#call;
    return replace === 'always' || (replace === undefined && replacing);
  }

  #taken(name: string, rel: string, entry: 'file' | 'link') {
    const takes = this.#call.replace === undefined;
    const hint = takes ? `add --replace to replace ${rel}` : 'pick another name';
    const stands = entry === 'link' ? 'is a link' : 'exists and holds other bytes';
    const issue = withHint(alreadyExists.issue(`${name} ${stands}`), hint);
    return refusedWith([takes ? issue.next(this.#call.retry()) : issue], NOTHING_CHANGED);
  }

  #atField<Returned>(file: File, work: () => Returned): Returned {
    return file instanceof Handle ? file.within(work) : work();
  }
}

// Two writes can name one file: APFS reads both Unicode forms of a name as one, and folds case.
function identityOf(to: Target) {
  const { disk } = located();
  const path = to.path.normalize('NFC');
  const standing = disk.parent(to.directories[0] ?? to.path);
  return foldsCase(standing) ? path.toUpperCase().toLowerCase() : path;
}

function foldsCase(directory: string): boolean {
  const { disk } = located();
  const parent = disk.parent(directory);
  // No name on the way tells, so it counts as folding, which refuses more, never less.
  if (parent === directory) return true;
  const name = directory.slice(parent.endsWith('/') ? parent.length : parent.length + 1);
  const swapped = [...name]
    .map(char => (char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase()))
    .join('');
  if (swapped === name) return foldsCase(parent);
  const real = disk.real(directory);
  return real !== undefined && disk.real(disk.join(parent, swapped)) === real;
}

function handleOf(file: File) {
  if (file instanceof Handle === false) {
    const issue = declaration.issue('a write names a file that no root of adx made');
    throw refusedWith([issue], NOTHING_CHANGED);
  }
  if (isReadOnly(file.root)) {
    const message = `the plan writes ${shown(file.path)} into the root ${file.root.name}, which only reads`;
    throw refusedWith([declaration.issue(message)], NOTHING_CHANGED);
  }
  const outside = file.writeIssue();
  if (outside !== undefined) throw refusedWith([outside], NOTHING_CHANGED);
  return file;
}

function checkedIssues(value: Handle | Tree | RemoteHandle, path: Path<string>): readonly Issue[] {
  if (value instanceof RemoteHandle) return [value.issue()].filter(issue => issue !== undefined);
  const kind = value instanceof Tree ? 'dir' : value.kind;
  if (kind === 'plain' || kind === 'walked') return [];
  const checked = trySync$(() =>
    value.within(() => kindIssue(value.root, value.path, kind, value.name)),
  );
  const { data: issue, error } = checked;
  const standsBeside = error instanceof Refused && error.issues.length > 0 && error.kind !== 'bug';
  if (error === null)
    return issue === undefined ? [] : [issue.path === undefined ? issue.at(path) : issue];
  if (standsBeside) return error.issues;
  throw error;
}

function distinct(issues: readonly Issue[]) {
  const seen = new Set<string>();
  return issues.filter(issue => {
    const key = JSON.stringify(issueAnswer(issue));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function* handlesIn(
  value: unknown,
  path: (string | number)[],
): Generator<[Handle | Tree | RemoteHandle, Path<string>]> {
  const [field, ...below] = path;
  const handled = value instanceof Handle || value instanceof Tree || value instanceof RemoteHandle;
  if (handled && typeof field === 'string') {
    yield [value, [field, ...below]];
    return;
  }
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) yield* handlesIn(item, [...path, index]);
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  for (const [key, item] of Object.entries(value)) yield* handlesIn(item, [...path, key]);
}

function sameAsFile(path: string, bytes: Uint8Array) {
  const { disk } = located();
  if (disk.size(path) !== bytes.length) return false;
  const old = disk.read(path, bytes.length);
  return old !== undefined && sameBytes(old, bytes);
}

function changedText(path: string) {
  const { disk } = located();
  const old = disk.read(path, CHANGES_BYTES);
  return old === undefined ? undefined : disk.decode(old);
}

const sameBytes = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

function removed(temps: readonly string[]) {
  const { disk } = located();
  return temps.filter(temp => temp !== '' && trySync$(() => disk.remove(temp)).error !== null);
}

function unmade(directories: readonly string[]) {
  const { disk } = located();
  return [...directories]
    .reverse()
    .filter(directory => trySync$(() => disk.removeDirectory(directory)).error !== null);
}

function leftText(left: readonly string[], tried: number) {
  if (left.length > 0) return `Left behind: ${left.map(shown).join(', ')}.`;
  if (tried === 0) return 'No temporary file is left.';
  return tried === 1 ? 'The temporary file was removed.' : 'The temporary files were removed.';
}

function movedText(staged: readonly Staged[], failed: number) {
  if (failed === 0) return NOTHING_CHANGED;
  const names = (list: readonly Staged[]) => list.map(({ rel }) => shown(rel)).join(', ');
  return `Moved in: ${names(staged.slice(0, failed))}. Not moved: ${names(staged.slice(failed))}.`;
}
