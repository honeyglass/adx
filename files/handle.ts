import { shown, trySync$ } from '@honeyglass/utils/ts';
import {
  aboutFile,
  actionOfIssue,
  declaration,
  factsOf,
  inputTooLarge,
  isPath,
  issueAnswer,
  nearestIssues,
  NOTHING_CHANGED,
  otherVersionIssue,
  pathErrorOf,
  placedAnew,
  Refused,
  refusedOf,
  refusedWith,
  safeParse,
  saidAnew,
  shownAs,
  storedInvalid,
  systemRefused,
  UNKNOWN_STATE,
  unlisted,
} from '#core';
import type { Issue } from '#core';
import type { Checked, Dir, File, Path, Root, Schema, Stored } from '#core';
import {
  chosenRel,
  cleaned,
  found,
  noFile,
  noDirectory,
  notFound,
  openedOrThrown,
  readOrThrown,
  writeIssue,
} from './paths.ts';
import { located } from './located.ts';
import { placeOf, shippedIssue } from './roots.ts';
import { systemIssue } from './handle.system.ts';

export type Kind = 'plain' | 'walked' | 'in' | 'out' | 'dir';

export type Named = { at?: Place; label?: string; typed?: string };

export type Place = Path<string> | Root;

export class Handle implements File {
  readonly root: Root;
  readonly path: string;
  readonly kind: Kind;
  readonly #named: Placed;
  readonly #given: string;
  readonly #typed: string | undefined;
  readonly #shown: string;

  constructor(root: Root, path: string, kind: Kind, named: Named) {
    this.root = root;
    this.#given = path;
    this.path = cleaned(kind === 'plain' ? path : chosenRel(root, path, kind === 'out'));
    this.kind = kind;
    this.#typed = named.typed;
    this.#shown = shownOf(this.path, path, named.typed);
    this.#named = new Placed(
      root,
      `the file ${shown(this.#shown)}`,
      named,
      this.chosen,
      this.#shown,
    );
    shownAs(this, this.path);
  }

  get typed() {
    return this.#typed ?? this.#given;
  }

  get chosen() {
    return this.kind !== 'plain';
  }

  writeIssue() {
    if (this.chosen === false) return undefined;
    return writeIssue(
      this.root,
      this.#given,
      this.#named.name(this.#typed ?? cleaned(this.#given)),
    );
  }

  get name() {
    return this.#named.name(this.#shown);
  }

  get label() {
    return this.#named.named(this.#shown);
  }

  place(at: Path<string>) {
    this.#named.place(at);
  }

  within<Returned>(work: () => Returned): Returned {
    return this.#named.within(work);
  }

  placed(error: unknown) {
    return this.#named.placed(error);
  }

  get exists() {
    return this.within(
      () => openedOrThrown(found(this.root, this.path, this.name, this.chosen)).path !== undefined,
    );
  }

  async bytes(limit: number) {
    return this.within(() => readBytes(this, limit));
  }

  async text(limit: number) {
    return this.within(() => textOf(this, readBytes(this, limit)));
  }

  json<Current>(limit: number, schema: Stored<Current, unknown>): Promise<Current>;
  json<FileSchema extends Schema>(limit: number, schema: FileSchema): Promise<Checked<FileSchema>>;
  async json(limit: number, schema: Schema | Stored<unknown>) {
    return this.within(() => this.#parsed(limit, schema));
  }

  #parsed(limit: number, schema: Schema | Stored<unknown>) {
    const refusal = isStored(schema) ? unlisted(schema, 'reads') : undefined;
    if (refusal !== undefined) throw refusal;
    const other = isStored(schema)
      ? undefined
      : otherVersionIssue('the json of a file', schema, undefined);
    if (other !== undefined) throw refusedWith([other], UNKNOWN_STATE);
    const text = textOf(this, readBytes(this, limit));
    if (isStored(schema)) {
      const read = trySync$(() => schema.parse(text));
      if (read.error !== null) throw aboutFile(read.error, { label: this.label, path: this.path });
      return read.data;
    }
    const parsed = trySync$((): unknown => JSON.parse(text));
    if (parsed.error !== null) throw invalid(`${this.name} holds no JSON`, parsed.error);
    const result = safeParse(schema, parsed.data);
    if (result.success) return result.data;
    const [first] = result.error.issues.flatMap(nearestIssues);
    const at = first?.path.join('.') ?? '';
    throw invalid(`${this.name} fails its schema at ${shown(at)}: ${first?.message}`);
  }
}

export class Tree implements Dir {
  readonly root: Root;
  readonly path: string;
  readonly #shown: string;
  readonly #named: Placed;

  constructor(root: Root, path: string, named: Named) {
    this.root = root;
    this.path = cleaned(chosenRel(root, path, false));
    this.#shown = shownOf(this.path, path, named.typed);
    this.#named = new Placed(root, `the directory ${shown(this.#shown)}`, named, true, this.#shown);
    shownAs(this, this.path);
  }

  get name() {
    return this.#named.name(this.#shown);
  }

  place(at: Path<string>) {
    this.#named.place(at);
  }

  within<Returned>(work: () => Returned): Returned {
    return this.#named.within(work);
  }

  async *walk(suffix = ''): AsyncIterable<File> {
    const at = this.#named.within(() =>
      openedOrThrown(found(this.root, this.path, this.name, true)),
    );
    if (at.path === undefined) return;
    yield* walked(this.root, at.rel, at.path, suffix, this.#named);
  }
}

const shownOf = (path: string, given: string, typed: string | undefined) =>
  typed !== undefined && path === cleaned(given) ? typed : path;

export const handle = (root: Root, path: string, kind: Kind, named: Named) =>
  new Handle(root, path, kind, named);

export const tree = (root: Root, path: string, named: Named) => new Tree(root, path, named);

export function listed(root: Root, directory: string, suffix: string, named: Named) {
  const of = `the list ${shown(directory)}`;
  new Placed(root, of, named, false, undefined).allowed();
  const list = new Placed(root, of, { at: root }, false, undefined);
  const read = list.within(() => {
    const at = openedOrThrown(found(root, directory, shown(directory), false));
    if (at.path === undefined && placeOf(root)?.kind === 'fixed') throw refused(notFound(root, of));
    if (at.path === undefined) return undefined;
    if (at.entry !== 'directory') throw refused(noDirectory(shown(directory), at.entry));
    const real = at.path;
    return { rel: at.rel, names: readOrThrown(() => located().disk.names(real)) };
  });
  if (read === undefined) return [];
  return read.names
    .filter(name => name.endsWith(suffix) && name.length > suffix.length)
    .map(name => {
      const stem = name.slice(0, name.length - suffix.length);
      return Object.assign(handle(root, joined(read.rel, name), 'plain', named), { stem });
    });
}

export function directoryAt(root: Root, rel: string) {
  const of = `the directory ${shown(rel)}`;
  return new Placed(root, of, { at: root }, false, undefined).within(() => {
    const at = openedOrThrown(found(root, rel, shown(rel), false));
    if (at.path === undefined) throw refused(notFound(root, of));
    if (at.entry !== 'directory') throw refused(noDirectory(shown(rel), at.entry));
    return at.path;
  });
}

// Refused past the limit, never cut: a cut text that is written back would lose the rest.
export function readBytes(file: Handle, limit: number) {
  const { root, kind, name } = file;
  const at = openedOrThrown(found(root, file.path, name, file.chosen));
  if (at.path === undefined) throw refused(notFound(root, name));
  if (at.entry !== 'file') throw refused(noFile(name, at.entry));
  const { disk } = located();
  const path = at.path;
  const read = trySync$(() => disk.read(path, limit));
  if (read.error !== null) throw refusedOf(read.error, NOTHING_CHANGED);
  if (read.data === undefined)
    throw refused(tooLarge(kind, `${name} holds more than ${limit} bytes`));
  return read.data;
}

// Refused, never repaired: a repaired text that is written back would lose the original bytes.
export function textOf(file: Handle, bytes: Uint8Array) {
  const text = located().disk.decode(bytes);
  if (text !== undefined) return text;
  throw refused(storedInvalid.issue(`${file.name} holds bytes that are no UTF-8 text`));
}

const tooLarge = (kind: Kind, message: string) =>
  kind === 'in' ? inputTooLarge.issue(message) : storedInvalid.issue(message);

// Each entry is looked at when the walk reaches it, so a walk that stops early costs no more.
async function* walked(
  root: Root,
  rel: string,
  real: string,
  suffix: string,
  directory: Placed,
): AsyncIterable<File> {
  const { disk } = located();
  const names = directory.within(() => readOrThrown(() => disk.names(real)));
  const at = directory.at();
  for (const name of names) {
    const path = disk.join(real, name);
    const entry = directory.within(() => readOrThrown(() => disk.entry(path)));
    if (entry === 'directory') yield* walked(root, joined(rel, name), path, suffix, directory);
    if (entry !== 'directory' && name.endsWith(suffix)) {
      yield handle(root, joined(rel, name), 'walked', at === undefined ? {} : { at });
    }
  }
}

class Placed {
  readonly #root: Root;
  readonly #of: string;
  readonly #label: string | undefined;
  readonly #chosen: boolean;
  readonly #written: string | undefined;
  #at: Place | undefined;

  constructor(
    root: Root,
    of: string,
    { at, label }: Named,
    chosen: boolean,
    written: string | undefined,
  ) {
    this.#root = root;
    this.#of = of;
    this.#at = at;
    this.#label = label;
    this.#chosen = chosen;
    this.#written = written;
  }

  at() {
    return this.#at;
  }

  place(at: Path<string>) {
    this.#at ??= at;
  }

  named(path: string) {
    return this.#label === undefined ? undefined : `The ${this.#label} ${shown(path)}`;
  }

  name(path: string) {
    return this.named(path) ?? shown(path);
  }

  within<Returned>(work: () => Returned): Returned {
    this.allowed();
    const { data, error } = trySync$(work);
    if (error === null) return data;
    throw this.placed(error);
  }

  placed(error: unknown) {
    const at = this.#at;
    if (error instanceof Refused === false) return error;
    const failed = pathErrorOf(error);
    const resaid: Issue[] = [];
    const own = (issue: Issue) => {
      if (failed === undefined || issue.code !== SYSTEM_REFUSED) return issue;
      const said = systemIssue(failed, this.#root, this.#chosen, this.#written);
      resaid.push(said);
      return said;
    };
    const placed = (issue: Issue) => {
      if (issue.path !== undefined || at === undefined) return issue;
      return isPath(at) ? issue.at(at) : issue.at(at);
    };
    const ofFile = (issue: Issue) => issue.path === undefined && actionOfIssue(issue) !== 'bug';
    const shipped = (issue: Issue) => (this.#chosen ? issue : shippedIssue(this.#root, issue));
    const issues = error.issues.map(issue => (ofFile(issue) ? shipped(placed(own(issue))) : issue));
    const [first, ...rest] = issues;
    if (first === undefined) return error;
    const [said] = resaid;
    const cause =
      said === undefined || failed === undefined
        ? error
        : saidAnew(issueAnswer(said).message ?? '', failed, error);
    return placedAnew(error, [first, ...rest], cause);
  }

  allowed() {
    const at = this.#at;
    if (at === undefined) return;
    if (isPath(at) ? located().fields.includes(at[0]) : at === this.#root) return;
    const where = isPath(at) ? `the field ${at.join('.')}` : `the root ${at.name}`;
    const message = `${this.#of} of the root ${this.#root.name} stands at ${where}, which is neither a field of the command nor its root`;
    throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
  }
}

const SYSTEM_REFUSED = factsOf(systemRefused).code;

const joined = (path: string, name: string) => (path === '.' ? name : `${path}/${name}`);

const refused = (issue: Issue) => refusedWith([issue], NOTHING_CHANGED);

const isStored = (schema: Schema | Stored<unknown>): schema is Stored<unknown> =>
  'safeParse' in schema === false;

const invalid = (message: string, cause?: unknown) =>
  refusedWith([storedInvalid.issue(message)], NOTHING_CHANGED, cause);
