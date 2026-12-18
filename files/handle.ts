/**
 * A file and a directory of a root, as a handler reads them.
 *
 * Handle, handle: a file of a root, from root.file(), from a path of the input, or from a walk.
 * Tree, tree: a directory of a root, from a path of the input.
 * listed: the entries of one directory of a root whose names end in a suffix, for root.list().
 * directoryAt: where a directory of a root lies, for root.dir().
 * readBytes, textOf: the bytes of a file, at most a limit, and their text, for a read and for
 * files.update.
 *
 * A handle holds its root and its path, and finds the file only when it is used, inside the call
 * that runs. Every read takes a limit: a file past it is refused, never cut, since a cut text
 * written back by files.update would lose the rest. No read, walk or list follows a link: a list
 * and a walk name every entry, whatever it is, and a read of one that is no regular file is
 * refused, so nothing is passed over in silence.
 *
 * @example const text = await home.file('notes.txt', { label: 'notes' }).text(4096);
 */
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
  pathErrorOf,
  placedAnew,
  Refused,
  refusedOf,
  refusedWith,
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

/**
 * What the field of a handle takes; `plain` is a handle the author made, which no field checks,
 * and `walked` an entry below a directory the caller named, which a walk found.
 */
export type Kind = 'plain' | 'walked' | 'in' | 'out' | 'dir';

/**
 * Where the refusals of a file or a directory stand, a place of the input or a root, and the label
 * for it in a message. A path field leaves `at` out: the call sets it to the place of the value
 * in the input. `typed` is the path as the caller typed it, where adx walks another form of it,
 * such as a `..` joined to a directory, so every message names it as typed.
 */
export type Named = { at?: Place; label?: string; typed?: string };

/** A field with the parts below it, or a root for a file no field names. */
export type Place = Path<string> | Root;

export class Handle implements File {
  readonly root: Root;
  readonly path: string;
  readonly kind: Kind;
  readonly #named: Placed;
  /** The path as the caller wrote it, which a write walks again to follow no link at its end. */
  readonly #given: string;
  /** The path as the caller typed it, where adx walks another form. */
  readonly #typed: string | undefined;
  /** The path as messages name it. */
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

  /** A field that walks another form names it, else the path stands as written. */
  get typed() {
    return this.#typed ?? this.#given;
  }

  /** Whether the caller chose the path, by a field of the input or a directory above it. */
  get chosen() {
    return this.kind !== 'plain';
  }

  /**
   * A write follows no link at its end, whatever field named the file: an inFile follows its
   * last link to read, and a write of it must not.
   *
   * @returns PATH_OUTSIDE when the path as written ends in a link outside the root, else undefined
   */
  writeIssue() {
    if (this.chosen === false) return undefined;
    return writeIssue(
      this.root,
      this.#given,
      this.#named.name(this.#typed ?? cleaned(this.#given)),
    );
  }

  /** The file as a message names it, such as "The CV cvs/jane.json", or by its path alone. */
  get name() {
    return this.#named.name(this.#shown);
  }

  /** The file as a message names it by its label, or undefined for a file without one. */
  get label() {
    return this.#named.named(this.#shown);
  }

  /** The place of the file in the input of the call, for a handle the input holds. */
  place(at: Path<string>) {
    this.#named.place(at);
  }

  /**
   * @param work - a use of the file
   * @returns what the work answers
   * @throws its refusal with each issue that stands nowhere at the field of the file, and any
   * other error as it came
   */
  within<Returned>(work: () => Returned): Returned {
    return this.#named.within(work);
  }

  /**
   * For a failure after the plan, such as the commit, whose place was checked at the plan.
   *
   * @param error - any error of a use of the file
   * @returns its refusal with each issue that stands nowhere at the place of the file, or the
   * error as it came
   */
  placed(error: unknown) {
    return this.#named.placed(error);
  }

  /**
   * Anything stands there, a link, a directory or a special file too, since a write would have to
   * replace it; a read of what is no regular file then refuses it.
   */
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

  json<Current>(limit: number, schema: Stored<Current, any>): Promise<Current>;
  json<FileSchema extends Schema>(limit: number, schema: FileSchema): Promise<Checked<FileSchema>>;
  async json(limit: number, schema: Schema | Stored<unknown>) {
    return this.within(() => this.#parsed(limit, schema));
  }

  #parsed(limit: number, schema: Schema | Stored<unknown>) {
    // A kind the tool does not list is its bug, whatever the file holds, or whether it is there.
    const refusal = isStored(schema) ? unlisted(schema, 'reads') : undefined;
    if (refusal !== undefined) throw refusal;
    const text = textOf(this, readBytes(this, limit));
    // A stored kind reads its own text, converting an older format, and knows no file.
    if (isStored(schema)) {
      const read = trySync$(() => schema.parse(text));
      if (read.error !== null) throw aboutFile(read.error, { label: this.label, path: this.path });
      return read.data;
    }
    const parsed = trySync$((): unknown => JSON.parse(text));
    if (parsed.error !== null) throw invalid(`${this.name} holds no JSON`, parsed.error);
    const result = schema.safeParse(parsed.data);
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

  /** The directory as a message names it. */
  get name() {
    return this.#named.name(this.#shown);
  }

  /** The place of the directory in the input of the call. */
  place(at: Path<string>) {
    this.#named.place(at);
  }

  /** @see Handle.within */
  within<Returned>(work: () => Returned): Returned {
    return this.#named.within(work);
  }

  /**
   * Each entry stands where the directory stands, the field that named the directory, and so does a
   * refusal met on the way, a system error of a directory below too.
   */
  async *walk(suffix = ''): AsyncIterable<File> {
    const at = this.#named.within(() =>
      openedOrThrown(found(this.root, this.path, this.name, true)),
    );
    if (at.path === undefined) return;
    yield* walked(this.root, at.rel, at.path, suffix, this.#named);
  }
}

// A path adx names relative to its root keeps that name; one it could not, which adx walks in
// another form than the caller typed, is named as typed.
const shownOf = (path: string, given: string, typed: string | undefined) =>
  typed !== undefined && path === cleaned(given) ? typed : path;

/** A handle for a path that leaves its root keeps the path as written, so its issue names it. */
export const handle = (root: Root, path: string, kind: Kind, named: Named) =>
  new Handle(root, path, kind, named);

export const tree = (root: Root, path: string, named: Named) => new Tree(root, path, named);

/**
 * @param root - the root of the directory
 * @param directory - the directory, relative to the root
 * @param suffix - the end of every name listed, such as `.json`
 * @param named - where the refusals of each entry stand, and the label for an entry
 * @returns each entry directly in the directory whose name ends in the suffix, whatever it is, by
 * name, with its stem; none when the directory is not there
 * @throws a bug refusal, DECLARATION, for a place of the list the allow-list refuses, before the
 * directory is read; a refusal at the root, since no field names the directory of a list: NOT_A_DIRECTORY
 * when anything else stands at the directory's place or on its way, and a system error
 */
export function listed(root: Root, directory: string, suffix: string, named: Named) {
  const of = `the list ${shown(directory)}`;
  // The list's own place is checked here, so a list whose entries are never read checks it too.
  new Placed(root, of, named, false, undefined).allowed();
  const list = new Placed(root, of, { at: root }, false, undefined);
  const read = list.within(() => {
    const at = openedOrThrown(found(root, directory, shown(directory), false));
    // the directories of a root at a fixed path are the tool's own, so a missing one is refused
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

/**
 * @param root - the root of the directory
 * @param rel - the directory, relative to the root
 * @returns the real path of the directory, for a run of a program to link in; adx hands it to no
 * handler
 * @throws a refusal at the root, as for the directory of a list: FILE_NOT_FOUND for a directory that
 * is not there, NOT_A_DIRECTORY when anything else stands at its place or on its way, PATH_OUTSIDE
 * for a path that leaves the root, and a system error; for a root at a fixed path each is a bug
 * of the install
 */
export function directoryAt(root: Root, rel: string) {
  const of = `the directory ${shown(rel)}`;
  return new Placed(root, of, { at: root }, false, undefined).within(() => {
    const at = openedOrThrown(found(root, rel, shown(rel), false));
    if (at.path === undefined) throw refused(notFound(root, of));
    if (at.entry !== 'directory') throw refused(noDirectory(shown(rel), at.entry));
    return at.path;
  });
}

/**
 * @param file - the file to read
 * @param limit - the most bytes the file may hold
 * @returns its bytes
 * @throws a refusal FILE_NOT_FOUND, NOT_A_FILE, INPUT_TOO_LARGE, or of a system error
 */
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

/**
 * Bytes that are no UTF-8 are refused, never turned into U+FFFD, so a text written back by
 * files.update holds what the file held.
 *
 * @param file - the file the bytes came from
 * @param bytes - its bytes
 * @returns its text, a byte order mark kept
 * @throws a refusal STORED_INVALID for bytes that are no UTF-8
 */
export function textOf(file: Handle, bytes: Uint8Array) {
  const text = located().disk.decode(bytes);
  if (text !== undefined) return text;
  throw refused(storedInvalid.issue(`${file.name} holds bytes that are no UTF-8 text`));
}

// A file the caller named is the caller's input; any other file is the tool's, which only the
// person can make smaller.
const tooLarge = (kind: Kind, message: string) =>
  kind === 'in' ? inputTooLarge.issue(message) : storedInvalid.issue(message);

// Each directory in the order of its names, entered; every other entry with the suffix named, a
// link to a directory too, which is not entered. A refusal of a directory on the way stands where the
// directory of the walk stands.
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
    // Each entry is looked at when the walk reaches it, so a walk that stops early costs no more.
    const entry = directory.within(() => readOrThrown(() => disk.entry(path)));
    if (entry === 'directory') yield* walked(root, joined(rel, name), path, suffix, directory);
    if (entry !== 'directory' && name.endsWith(suffix)) {
      yield handle(root, joined(rel, name), 'walked', at === undefined ? {} : { at });
    }
  }
}

/**
 * The place and the label of a file, a directory or a list. The place is set once: by root.file()
 * and root.list(), the author's `at` or else the root itself, or by the call for a value of the
 * input.
 */
class Placed {
  readonly #root: Root;
  readonly #of: string;
  readonly #label: string | undefined;
  readonly #chosen: boolean;
  readonly #written: string | undefined;
  #at: Place | undefined;

  /**
   * `of` names what is placed for the DECLARATION of a wrong place, such as "the file x.json";
   * `chosen` says whether the caller chose the path, which sorts its system errors: a missing
   * right or directory there is the caller's to fix by passing another path;
   * `written` is the path as the handle names it, which a system error outside the root names.
   */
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

  /** The place is checked before the work, so a wrong one fails whether the work fails or not. */
  within<Returned>(work: () => Returned): Returned {
    this.allowed();
    const { data, error } = trySync$(work);
    if (error === null) return data;
    throw this.placed(error);
  }

  // An issue that already stands somewhere, such as at the root, keeps its place, and so does a
  // bug, which stands at no place. A system error is said anew from its cause, the path relative
  // to the root, so a handler that takes the refusal reads no path of a root: not in an issue,
  // nor in the message or the cause of the refusal, which stands for the error.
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
      // TypeScript picks no overload of `at` for a union, so each branch narrows to one.
      return isPath(at) ? issue.at(at) : issue.at(at);
    };
    // A bug of the tool, such as a stored kind it does not list, is no refusal of the file. A file
    // no field chose, in a root at a fixed path, is one the tool ships. A field's path is checked
    // at the plan, which places a missing file or a wrong entry at the field; a refusal of its
    // use, such as a file too large, comes here and keeps its action.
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

  /**
   * An allow-list: the file's own root, or a top field of the command that runs.
   *
   * @throws a bug refusal, DECLARATION, for any other place
   */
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

// A Zod schema checks a value; a stored kind has no safeParse and reads the text itself.
const isStored = (schema: Schema | Stored<unknown>): schema is Stored<unknown> =>
  'safeParse' in schema === false;

const invalid = (message: string, cause?: unknown) =>
  refusedWith([storedInvalid.issue(message)], NOTHING_CHANGED, cause);
