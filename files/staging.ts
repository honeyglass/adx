/**
 * The writes of one call: the paths its input names, the files its plan stages, and the commit.
 *
 * Replace, staging: what the command says about replacing, and the writes of one call.
 *
 * A plan stages; nothing is written before it returns, and nothing on a dry run. A write of the
 * same bytes, and an update that answers the same text, stage nothing. Every staged file is
 * written whole beside its place, then all are renamed one after another: a failure before the
 * first rename leaves nothing, and one after it names the files already moved (rule 9). A rename
 * replaces a link at the target; no file is ever written through a link. A root that only reads
 * takes no write: a write or an update of one of its files is the tool's bug, refused before
 * anything is read, so no file and no directory is staged into it.
 *
 * @example const writer = staging({ replace: spec.replace, replacing: run.replace, retry });
 */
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

/**
 * `replace` is what the command declares; `replacing` whether the call said --replace; `retry`
 * the call again with --replace --dry-run, for the issue of a taken file.
 */
export type Replace = {
  replace: false | 'always' | undefined;
  replacing: boolean;
  retry: () => Step;
};

/** `file` is the handle the plan staged, whose place a failure of the commit stands at. */
type Staged = {
  file: Handle;
  rel: string;
  path: string;
  directories: readonly string[];
  bytes: Uint8Array;
  mode: number;
};

/** @param call - what the command and the call say about replacing */
export const staging = (call: Replace): Writer => new Staging(call);

class Staging implements Writer {
  writes = 0;
  readonly files: FileWriter;
  readonly #call: Replace;
  readonly #staged: Staged[] = [];
  /** The temporary files the commit made, in the order of the staged files. */
  readonly #temps: string[] = [];
  /** Every place the plan wrote or met unchanged, each once, by the name the disk knows it by. */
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
    // A failure stands at the place of the file it met.
    const failed = (file: Handle, error: unknown) => {
      const left = [...removed(this.#temps), ...unmade(made)];
      return file.placed(
        refusedOf(error, `${NOTHING_CHANGED} ${leftText(left, this.#temps.length)}`),
      );
    };
    const { disk } = located();
    // Only a directory counts as made; at anything else that appeared since the plan, such as a
    // link, the make fails, so no file is moved through it.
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
      // The failed one removed its own temporary file, and counts among those removed.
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
    // A link holds no text adx reads, so it changes as a whole.
    const before = to.entry === 'file' ? readOrThrown(() => changedText(to.path)) : undefined;
    const changes = changesOf(before, disk.decode(bytes), to.rel);
    return { ...written, replaces: true, changes };
  }

  // A file to change must stand and hold UTF-8 text; its mode stays.
  #update(file: File, limit: number, change: (old: string) => string): Written {
    const at = handleOf(file);
    const old = readBytes(at, limit);
    const text = textOf(at, old);
    // A stored kind the change reads knows no file, so a refusal of its text is said of it.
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

  // Two writes of one file in one plan would leave it to their order which one stays.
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

  // The command with --replace --dry-run shows what the replace would lose, so the agent can ask
  // the person first. A link at the target is taken as a file is, wherever it leads, and a
  // replace replaces the link.
  #taken(name: string, rel: string, entry: 'file' | 'link') {
    const takes = this.#call.replace === undefined;
    const hint = takes ? `add --replace to replace ${rel}` : 'pick another name';
    const stands = entry === 'link' ? 'is a link' : 'exists and holds other bytes';
    const issue = withHint(alreadyExists.issue(`${name} ${stands}`), hint);
    return refusedWith([takes ? issue.next(this.#call.retry()) : issue], NOTHING_CHANGED);
  }

  // A refusal of a file stands at its field, the one the author named or the one of the input
  // that holds it. Any other error, such as a bug in the function of an update, flies on as it
  // came.
  #atField<Returned>(file: File, work: () => Returned): Returned {
    return file instanceof Handle ? file.within(work) : work();
  }
}

/**
 * The name the disk knows a file by, so two writes that land in one file are found. The path is
 * NFC always, since APFS reads both forms of a name as one; its case is folded only where the
 * file system of the deepest directory that stands folds case, as APFS does and ext4 does not. The
 * upper case first folds `ß` with `SS` too.
 */
function identityOf(to: Target) {
  const { disk } = located();
  const path = to.path.normalize('NFC');
  const standing = disk.parent(to.directories[0] ?? to.path);
  return foldsCase(standing) ? path.toUpperCase().toLowerCase() : path;
}

/**
 * A property of the directory's file system, asked of the disk: the directory, or the nearest one above
 * whose name has a case, is found under its name in the other case as itself. A path with no
 * such name counts as folding, which refuses more, never less.
 */
function foldsCase(directory: string): boolean {
  const { disk } = located();
  const parent = disk.parent(directory);
  if (parent === directory) return true;
  const name = directory.slice(parent.endsWith('/') ? parent.length : parent.length + 1);
  const swapped = [...name]
    .map(char => (char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase()))
    .join('');
  if (swapped === name) return foldsCase(parent);
  const real = disk.real(directory);
  return real !== undefined && disk.real(disk.join(parent, swapped)) === real;
}

/**
 * Every write and update goes through here first, so no other way stages a file into a root that
 * only reads, nor a directory for one, nor a file through a link outside the root at its end.
 *
 * @throws a bug refusal, DECLARATION, for a file no root of adx made, and for a file of a root
 * that only reads
 */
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

/**
 * A refusal the check of one value meets, such as a system error on the way, stands at its field
 * beside the issues of the other values, so one answer names every one (rule 7). Only a field
 * checks its path here; the author's file and a walked entry come at their use.
 *
 * @param value - a handle the input holds
 * @param path - its place in the input
 * @returns the issues of its path or its address, none when it names what its field takes
 * @throws a bug, which ends the call, and any error that is no refusal of adx
 */
function checkedIssues(value: Handle | Tree | RemoteHandle, path: Path<string>): readonly Issue[] {
  if (value instanceof RemoteHandle) return [value.issue()].filter(issue => issue !== undefined);
  const kind = value instanceof Tree ? 'dir' : value.kind;
  if (kind === 'plain' || kind === 'walked') return [];
  const checked = trySync$(() =>
    value.within(() => kindIssue(value.root, value.path, kind, value.name)),
  );
  const { data: issue, error } = checked;
  // the kind decides, as in the answer; a refusal with no issue to show ends the call too, so
  // nothing passes in silence
  const standsBeside = error instanceof Refused && error.issues.length > 0 && error.kind !== 'bug';
  if (error === null)
    return issue === undefined ? [] : [issue.path === undefined ? issue.at(path) : issue];
  if (standsBeside) return error.issues;
  throw error;
}

// An issue at a root, such as a missing marker, is met by every value of that root: it stands once.
function distinct(issues: readonly Issue[]) {
  const seen = new Set<string>();
  return issues.filter(issue => {
    const key = JSON.stringify(issueAnswer(issue));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Each handle the input holds, at any depth, with its place: the field first.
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

// The sizes first, so a large file of another size is never read.
function sameAsFile(path: string, bytes: Uint8Array) {
  const { disk } = located();
  if (disk.size(path) !== bytes.length) return false;
  const old = disk.read(path, bytes.length);
  return old !== undefined && sameBytes(old, bytes);
}

// The text a replace compares with: none for a file past CHANGES_BYTES or of bytes no UTF-8.
function changedText(path: string) {
  const { disk } = located();
  const old = disk.read(path, CHANGES_BYTES);
  return old === undefined ? undefined : disk.decode(old);
}

const sameBytes = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

// Each temporary file removed; those that could not be removed are answered. A failed stage has
// no name: it removed its own.
function removed(temps: readonly string[]) {
  const { disk } = located();
  return temps.filter(temp => temp !== '' && trySync$(() => disk.remove(temp)).error !== null);
}

// The directories the commit made, the deepest first, so "Nothing was changed" holds.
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
