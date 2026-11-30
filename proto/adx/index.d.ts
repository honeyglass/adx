// Type-only prototype of the public API of adx v2. No implementation.
import type { z } from 'zod';
import { RefusalError } from '@honeyglass/utils/ts';

type Obj = z.ZodObject;
type Empty = z.ZodObject<{}>;
type Maybe<T> = T | Promise<T>;
export type Kind = 'fix' | 'retry' | 'ask' | 'bug';
// A schema without named fields (the empty global) has no field, not every string.
export type Field<S extends Obj> = string extends keyof z.output<S>
  ? never
  : keyof z.output<S> & string;
type Plain<T> = string extends keyof T ? unknown : T;
type In<S extends Obj> = Plain<z.output<S>>;
type Given<S extends Obj> = Plain<z.input<S>>;

// steps
export interface Step {
  readonly does: string;
  readonly command?: string;
}
/**
 * `L` names the fields the step can list: those with a source in the `values` of the command.
 * `N` names the fields `needs` takes. A field is listed or needed, never both.
 */
export interface CommandStep<
  I,
  L extends string = never,
  N extends string = keyof I & string,
> extends Step {
  /**
   * Only for an optional field the step still needs; required fields are derived. A field the
   * step lists does not compile.
   */
  needs<K extends N = never>(...fields: K[]): CommandStep<I, Exclude<L, K>, N>;
  /**
   * For a step that is the command of an issue, as in a `hint`. adx takes each named field from
   * the refused call only when this command would accept the value in a real call: it passes the
   * schema, it stands in the list of the field's source, and with `fresh` the name is not taken.
   * adx checks the values together, as one call of this command, in the order of its fields; a
   * value that waits for another field is checked once that field is taken. A value that moves
   * another out of its list stays out, and so does one with which the source of the field the
   * step `lists` refuses a call it takes without the value. When adx cannot check a value, the
   * field stays out: a source that answers `needs`, or one that calls a remote. adx blocks every
   * remote while it answers a refusal, so no request goes out.
   */
  carry(...fields: (keyof I & string)[]): CommandStep<I, L, N>;
  /**
   * The step names the option of this field without a value, so the call lists the values the
   * field takes, and the field stays out of `needs`. Only a field with a source in the `values` of
   * this command compiles, and only one the step gave no value and does not name in `needs`.
   */
  lists<K extends L>(field: K): CommandStep<I, L, Exclude<N, K>>;
}
/** A step for the person: it has a `does` and no command. */
export function tell(does: string): Step;
/** adx's own command `schema`, for a step to it. */
export const schema: {
  /**
   * A step to `schema <name>`. The name is a shape of the tool's `shapes`, or a command by its
   * words, such as `profile set`. A name `schema` does not know is a `DECLARATION` error: in a
   * `hint` at startup, in `start`, `next`, `after` or at an issue when the call writes the step.
   */
  step(name: string): Step;
};

// codes and refusals
export class Issue<P extends string = string> {
  readonly code: string;
  /**
   * Where the issue stands: the field, then the parts below it, if any. The answer writes it with
   * dots, such as `people.1.lang`. An issue at a root stands at the name of the root. An issue
   * from `code.issue()` has none.
   */
  readonly path?: readonly [P, ...(string | number)[]];
  /** Adds a command the agent can run as the next move. */
  command(step: Step): Issue<P>;
}
export class Refused<P extends string = string> extends RefusalError {
  readonly issues: readonly Issue<P>[];
}
export interface Code {
  /**
   * An issue at one field of the input, or at a place below it. A place below a field is a list:
   * the field first, then a key or an index per level, such as `['people', 1, 'lang']`.
   */
  at<P extends string>(path: P, message?: string): Issue<P>;
  at<const P extends string>(
    path: readonly [P, ...(string | number)[]],
    message?: string,
  ): Issue<P>;
  /**
   * An issue at a root, for a folder no field of the call names, such as a data folder that
   * holds no CV. Its path is the name of the root; adx ends the message with the folder of the
   * root, since a handler gets no path of a root.
   */
  at(root: Root, message?: string): Issue<never>;
  /** An issue that concerns no field, such as a server in maintenance. It has no `path`. */
  issue(message?: string): Issue<never>;
}
export function code(name: string, kind: Kind, hint: string): Code;
/** An issue as the answer writes it, for a tool that shows issues in a successful answer. */
export function issueAnswer(issue: Issue): NonNullable<Answer<unknown>['issues']>[number];
/**
 * The issue at a place of the input, for an issue a pure function made before the field that
 * named its value was known: the field first, then the place below it. Any path the issue had
 * is replaced, and an issue at a root stands at the field alone, its message without the folder.
 */
export function atField<const P extends string>(
  issue: Issue,
  path: readonly [P, ...(string | number)[]],
): Issue<P>;
/** For an effect that is no file and no request: `state` says what the failed call left. */
export function failed(state: string, cause: unknown): Refused;
/** The HTTP status of a failed send, to map it yourself. A read maps a status with `on`. */
export function status(error: unknown): number | undefined;
type Refuse<F extends string> = (...issues: [Issue<F>, ...Issue<F>[]]) => Refused<F>;
/**
 * Checks a part of the input in the handler, such as a part whose shape stored data picks. It
 * answers the checked value, or one `SCHEMA` issue per problem. Each issue stands at the path, plus
 * the place inside the part. The path is a list as `.at` takes it: a field first, then keys and
 * indexes. When the shape stands in the tool's `shapes`, the command of each issue is
 * `schema <name>`, else `schema <command>`. With `as`, adx looks for that shape in `shapes` in
 * place of the checked one. The handler reports the issues with `refuse`.
 */
export function check<S extends z.ZodType, const P extends string>(
  shape: S,
  value: unknown,
  path: readonly [P, ...(string | number)[]],
  options?: { as: z.ZodType },
): { data: z.output<S>; issues: null } | { data: null; issues: [Issue<P>, ...Issue<P>[]] };

// sources: everything that says where a field's values come from stands in `values`
export type Choice = { value: string; does?: string };
declare const needsBrand: unique symbol;
export interface Needs<K extends string> {
  readonly [needsBrand]: K;
}
/**
 * Returned by a source that cannot answer before other fields are known.
 * Name every field that is surely missing at this point; adx refuses with one issue per field.
 */
export function needs<K extends string>(...fields: [K, ...K[]]): Needs<K>;
/**
 * A source answers the choices, `needs`, or `refuse(...issues)` for what keeps it from listing,
 * such as a data folder without a CV. adx answers that refusal as the refusal of the call, for
 * the option given alone and for a value it checks, of the kind of its first issue. An issue at
 * the field whose source refused names no call that lists that field.
 */
export type Source<I> = (
  input: Partial<I>,
  ctx: {
    refuse: <P extends keyof I & string>(...issues: [Issue<P>, ...Issue<P>[]]) => Refused<P>;
  },
) => Maybe<Choice[] | Needs<keyof I & string> | Refused<keyof I & string>>;
declare const freshBrand: unique symbol;
export interface Fresh<I> {
  readonly [freshBrand]: (input: Partial<I>) => Maybe<string[]>;
}
/** For a new name: answers the names already taken. It refuses nothing. */
export function fresh<I>(taken: (input: Partial<I>) => Maybe<string[]>): Fresh<I>;
declare const refBrand: unique symbol;
export interface ListRef {
  readonly [refBrand]: 'key' | 'detail';
}
type AnyList = ListCommand<any, any, any, any>;
/** The field takes a key of that list. */
export function keyOf(list: AnyList): ListRef;
/** The same, and this command is the one that shows one item of the list in full. */
export function detailOf(list: AnyList): ListRef;
export type Values<S extends Obj, G extends Obj = Empty, K extends Field<S> = Field<S>> = {
  [F in K]?: Source<In<S> & In<G>> | Fresh<In<S> & In<G>> | ListRef;
};

// stored data: one kind of file the tool keeps, with the number of its format
export interface Stored<T, Oldest = T> {
  readonly name: string;
  readonly version: number;
  /**
   * Declares one older format and the step to the format after it. Name the formats from the
   * newest down, so `up` answers what the call before it takes.
   */
  from<S extends z.ZodType>(
    version: number,
    shape: S,
    up: (old: z.output<S>) => Oldest,
  ): Stored<T, z.output<S>>;
  /** The JSON text of one item, with `"version"` set to the current number. */
  stringify(value: T): string;
  /** Reads the JSON text of one item; an older format is converted, a newer one is refused. */
  parse(text: string): T;
}
/** The format number counts the stored fields of this kind, not the release of the tool. */
export function stored<S extends z.ZodType>(
  name: string,
  version: number,
  shape: S,
): Stored<z.output<S>>;

// roots and files
export interface File {
  readonly rel: string;
  /**
   * True for anything that stands at the path: a file, a folder, a link wherever it leads, a
   * special file. A read of what is no regular file is then `NOT_A_FILE`, never a missing file.
   */
  readonly exists: boolean;
  text(limit: number): Promise<string>;
  bytes(limit: number): Promise<Uint8Array>;
  /** Reads a file of a stored kind; an older format is converted in memory, a newer one is refused. */
  json<T>(limit: number, shape: Stored<T, any>): Promise<T>;
  json<S extends z.ZodType>(limit: number, shape: S): Promise<z.output<S>>;
}
export interface Dir {
  readonly rel: string;
  /**
   * Every entry below the folder whose name ends in the suffix, in sorted order. It enters each
   * folder and names everything else, a link too, and enters no link.
   */
  walk(suffix?: string): AsyncIterable<File>;
}
/**
 * `ReadOnly` says whether adx stages no write into the root: true for a root made with
 * `readOnly: true`, false for any other, and `Root` alone is either. Only `dir` reads it. Each
 * form passes for `Root`, and `Root` passes for neither.
 */
export interface Root<out ReadOnly extends boolean = boolean> {
  readonly name: string;
  /**
   * A file of the root that the handler names. `at` is the field of the call the file belongs
   * to, `as` the word for it in a sentence: `home.file('cvs/jane.json', { at: 'cv', as: 'CV' })`.
   * Every refusal of the file stands at `at`, and its message names `as`, such as "The CV
   * cvs/jane.json holds no JSON". A file no field names stands at its root, `{ at: home, as }`.
   */
  file(rel: string, options: { at: string | Root; as: string }): File;
  /**
   * Every entry of the folder whose name ends in the suffix, whatever it is: a file, a folder, a
   * link, a special file. A read of one that is no regular file is `NOT_A_FILE`. A missing folder
   * is an empty list, in a root at a fixed path a refusal of kind `bug`; anything else at the
   * place of the folder, or on its way, is `NOT_A_FOLDER`.
   * adx follows no link below the folder of a root. `at` and `as` are those of `file`, for every
   * entry; the refusal of the folder itself stands at the root.
   */
  list(
    folder: string,
    suffix: string,
    options: { at: string | Root; as: string },
  ): Promise<(File & { stem: string })[]>;
  /**
   * A folder of the root, for the run of a program to link in: `put: { fonts: assets.dir('fonts')
   * }`. Nothing is looked up until the run. A run takes only a folder of a root that only reads;
   * that of any other root, of a union of both or of `Root` alone does not compile in `put`. A
   * folder that is missing, or no folder, is refused at the root, in a root at a fixed path as a
   * bug of the install.
   */
  dir(rel: string): LinkedDir<ReadOnly>;
}
declare const sourceOf: unique symbol;
/**
 * Where a root lies, made by envDir, marker or cwd. The brand exists on the type level only, so a
 * string, the fixed path of a root that only reads, is no source.
 */
export interface RootSource {
  readonly [sourceOf]?: never;
}
/**
 * A folder the person can move with a variable. Without a location, the folder is `~/.<tool name>`,
 * such as `~/.hello`; a second argument sets a location of its own.
 */
export function envDir(variable: string, location?: string): RootSource;
export function marker(file: string): RootSource;
export const cwd: RootSource;
/**
 * A root from `envDir` also takes an option named after the root, such as `--home`, which wins
 * over the variable. The option cannot be switched off. `does` says what the folder holds, as
 * the `does` of a command; `schema` shows it with the place of the root. A field of a command
 * may not have the name of a root. `readOnly: true` makes a root adx stages no write into, such
 * as the person's files below a folder: a write or an update of one of its files is a bug of the
 * tool, and an `outFile` of it is `DECLARATION` at startup. The type of the root says whether it
 * only reads: `Root<true>` with `readOnly: true`, `Root<false>` without it.
 */
export function root<N extends string, const R extends boolean = false>(
  name: N,
  from: RootSource,
  options: { does: string; readOnly?: R },
): Root<R> & { readonly name: N };
/**
 * A root at a fixed absolute path, such as a folder the package ships: it only reads, takes no
 * option, and `schema` shows no place for it. The test kit reads the real folder and takes no
 * seed for it. A path that is not absolute is `DECLARATION` at startup. A refusal of a file the
 * tool names there, by `file` or `list`, and of the folder itself, is kind `bug`: the install is
 * broken. A path field over it keeps its kinds.
 */
export function root<N extends string>(
  name: N,
  from: string,
  options: { does: string; readOnly: true },
): Root<true> & { readonly name: N };
/**
 * A path of a folder the caller names, relative to the root or absolute leading into the root,
 * which adx then names relative to it; anything else is `PATH_OUTSIDE`. `as` is the word for the
 * folder in a message.
 * A walked entry's refusal stands at the field, its message naming the entry by its path.
 * With a list of roots, the folder lies in the first root the path leads into: see `inFile`.
 */
export function dir(
  roots: Root | readonly [Root, ...Root[]],
  options: { as: string },
): z.ZodType<Dir, string>;
/**
 * A path of a file to read that the caller names, relative to the root or absolute leading into
 * the root, which adx then names relative to it; anything else is `PATH_OUTSIDE`. `as` is the
 * word for the file in a sentence; adx knows the field. Every refusal of the file stands at its
 * field, and its message names `as`. A path the system refuses, for a right, a folder or a
 * read-only place, is `PATH_REFUSED`.
 * With a list of roots, a relative path counts from the first, and one whose `..` leads out of it
 * may lead into a later one; an absolute path belongs to the first root its way leads into. The
 * file's `rel` is relative to that root; a step names it from `/`. A path in
 * none is `PATH_OUTSIDE`, named as typed. A listed root the tool does not have is `DECLARATION`.
 */
export function inFile(
  roots: Root | readonly [Root, ...Root[]],
  options: { as: string },
): z.ZodType<File, string>;
/**
 * A path of a file to write that the caller names, in one root, as `inFile` reads one; a write
 * at a link outside the root is `PATH_OUTSIDE`.
 */
export function outFile(root: Root, options: { as: string }): z.ZodType<File, string>;
export function id(): z.ZodString;
/** A string that may hold line breaks. */
export function multiline(): z.ZodString;

// remotes
export interface Request {
  readonly method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
}
type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
/** Maps a status to the value `get` answers for it, such as `{ 404: undefined }`. */
type On = { readonly [status: number]: unknown };
/**
 * Reads, and checks the answer against the schema. A status named in `on` answers the value
 * given there, so `{ on: { 404: undefined } }` answers `T | undefined`.
 */
type PathGet = <S extends z.ZodType, const O extends On = {}>(
  path: Path,
  answer: S,
  options?: { query?: Query; on?: O },
) => Promise<z.output<S> | O[keyof O]>;
/**
 * Reads the whole address a field of the call named, after at most `redirects` redirects: its
 * bytes, or its text, which must be UTF-8. Every address is https on port 443, with no user, at
 * a public address, checked again at every redirect; any other is `URL_NOT_ALLOWED`. Every
 * refusal of the read stands at `at`, the field that named the address. Its message names that
 * address, and quotes an address a redirect led on to, which is the server's text.
 */
interface AddressGet {
  (address: string, answer: 'bytes', options: { at: string }): Promise<Uint8Array>;
  (address: string, answer: 'text', options: { at: string }): Promise<string>;
}
/**
 * A send of a server remote; `unknown` on a public one and on `Remote` alone, which may be either,
 * so nothing is called on it. Not `never`: it vanishes in a union with a server remote's send and
 * passes for any function. The brackets keep `boolean` from splitting into its two.
 */
type Send<Public extends boolean, Args extends unknown[]> = [Public] extends [false]
  ? (...args: Args) => Request
  : unknown;
/**
 * A server the tool talks to, or with `Public` true the open web. A public remote has `get`
 * alone: post, put, patch and delete are `unknown` on it, so a call of one does not compile.
 * `Remote` alone is either, as a tool lists its remotes, and nothing can be called on it. Each
 * form passes for `Remote`, and `Remote` passes for neither.
 */
export interface Remote<out Public extends boolean = boolean> {
  get: [Public] extends [true] ? AddressGet : [Public] extends [false] ? PathGet : unknown;
  post: Send<Public, [path: Path, body: unknown]>;
  put: Send<Public, [path: Path, body: unknown]>;
  patch: Send<Public, [path: Path, body: unknown]>;
  delete: Send<Public, [path: Path]>;
}
export interface Auth {}
export function bearer(variable: string): Auth;
/**
 * The address from the variable, else the fallback. The variable may name only the host of the
 * fallback or a host of the list, written as an address writes it, such as
 * `staging.tracker.example.com` or `127.0.0.1:8080`; any other is `URL_NOT_ALLOWED`.
 */
export function envUrl(variable: string, fallback: string, hosts?: readonly string[]): string;
/**
 * `seconds`: the longest one try of a request takes, its answer and, for a public remote, its
 * redirects included. `bytes`: the largest answer adx reads, counted as it comes off the network
 * and once decoded. Each is a whole number up to adx's own, 30 seconds and 16 MiB, which holds
 * when it is left out; a higher one is `DECLARATION`. Off the network adx reads at most `bytes`
 * and the 16 KiB a head may take, framing included. An answer in an encoding adx does not read,
 * neither none, `identity`, gzip, deflate nor br, is `REMOTE_REFUSED`.
 */
type Limits = { seconds?: number; bytes?: number };
/**
 * A remote under its key, which `schema` and messages to the author name, and `as`, the words a
 * message to the caller names it by, such as "GET /tickets/7 of the tracker". Every request of
 * every remote sends `user-agent: <name>/<version>` of the tool.
 */
export function remote(
  name: string,
  at: { as: string; url: string; auth?: Auth; public?: never; redirects?: never } & Limits,
): Remote<false>;
/**
 * A remote for the open web: `public: true` stands in place of `url`. It takes no `auth`, and
 * follows at most `redirects` redirects, up to adx's own five, which holds when it is left out.
 */
export function remote(
  name: string,
  at: { as: string; public: true; redirects?: number; url?: never; auth?: never } & Limits,
): Remote<true>;

// programs
declare const insideRun: unique symbol;
declare const linkedIn: unique symbol;
/** A place inside the folder of a run. It has no member: adx alone knows which place. */
interface RunDir {
  readonly [insideRun]: true;
}
/** One argument, or one value of `env`: a text, or a list of parts that adx joins. */
type Arg = string | readonly (string | RunDir)[];
/**
 * A folder a run links in, typed by whether its root only reads; a folder beside a program
 * counts as one that only reads.
 */
interface LinkedDir<out ReadOnly extends boolean = boolean> {
  readonly [linkedIn]: ReadOnly;
}
type Dots = '.' | '..';
/**
 * A text that names a place inside the folder of a run: its parts between `/` are names, so
 * none is empty, `.` or `..`, and it holds no NUL. A literal that names none is `never`, so it
 * does not compile; a text that is no literal is checked where its path is built, at the run.
 */
type Inside<R extends string> = string extends R
  ? R
  : R extends
        | ''
        | `/${string}`
        | `${string}/`
        | `${string}//${string}`
        | `${string}\0${string}`
        | Dots
        | `${Dots}/${string}`
        | `${string}/${Dots}`
        | `${string}/${Dots}/${string}`
    ? never
    : R;
/** A text that names a folder beside a program: relative, `..` allowed, and without NUL. */
type Beside<R extends string> = string extends R
  ? R
  : R extends '' | `/${string}` | `${string}\0${string}`
    ? never
    : R;
/** The files a run writes and the folders it links in, by their place in the folder. */
type Put = Readonly<Record<string, Uint8Array | LinkedDir<true>>>;
/** Each key that names no place inside the folder of the run makes its entry `never`. */
type InsideKeys<P> = {
  readonly [K in keyof P]: K extends string
    ? [Inside<K>] extends [never]
      ? never
      : unknown
    : unknown;
};
export interface Program {
  /**
   * Runs the program in a fresh folder and answers the bytes of `take`. Every part is required:
   * `at` is the field of the call every refusal of the run stands at, `put` the files adx
   * writes and the folders it links in before the start, and only the variables of `env` reach
   * the program.
   */
  run<const T extends string, const P extends Put>(options: {
    at: string;
    args: readonly Arg[];
    put: P & InsideKeys<P>;
    take: T & Inside<T>;
    env: Readonly<Record<string, Arg>>;
  }): Promise<Uint8Array>;
  /** A folder beside the program, relative to the folder its file really lies in. */
  dir<const R extends string>(rel: R & Beside<R>): LinkedDir<true>;
}
/**
 * A program the tool runs, under its key, which `schema` and messages to the author name. `as`
 * is the words a message to the caller names it by. adx looks for it at `paths`, in order, each
 * absolute, and nowhere else, not in `PATH`. `seconds` is the longest run, after which adx stops
 * the program and every child in its process group; `bytes` the largest file adx reads back. `missing`,
 * `failed` and `timeout` are the codes adx raises when the program lies at none of its paths,
 * when it ends with an error or leaves no file or a larger one, and when adx stops it.
 */
export function program(
  name: string,
  declared: {
    as: string;
    paths: readonly string[];
    seconds: number;
    bytes: number;
    missing: Code;
    failed: Code;
    timeout: Code;
  },
): Program;
/**
 * A place inside the folder of a run, for an argument or a value of `env`: adx writes its path
 * there itself, and nothing a handler can read gives it. Without an argument, the folder itself.
 */
export function runDir(): RunDir;
export function runDir<const R extends string>(rel: R & Inside<R>): RunDir;

// lists
export interface Page {
  readonly cursor: string;
  readonly size: number;
}
export interface Listing<T> {
  items: T[];
  next?: string;
  total?: number;
}
export function paged<T>(all: readonly T[], page: Page): Listing<T>;

// answers
export interface Answer<O> {
  ok: boolean;
  applied?: boolean;
  kind?: Kind;
  state?: string;
  result?: O;
  next?: { does: string; command?: string; needs?: string[] }[];
  issues?: { code: string; path?: string; message: string; hint: string; command?: string }[];
}
/** The fake of a remote, or of a program the tool declares. */
export type Fake = { readonly remote: Remote } | { readonly program: Program };
export interface InvokeOptions {
  env?: Record<string, string>;
  fakes?: Fake[];
  /** One folder per root, by the root's name; a name that is no root of the tool is refused. */
  seed?: { readonly [root: string]: string | undefined };
  dryRun?: boolean;
  replace?: boolean;
}

// what a handler gets beside its input
/** What a replacement changes: JSON paths when both contents are JSON, else lines; at most 20 per list. */
export interface Changes {
  readonly added: readonly string[];
  readonly changed: readonly string[];
  readonly removed: readonly string[];
  /** How many entries the cap of 20 per list left out. */
  readonly more: number;
}
export interface Written {
  readonly file: string;
  readonly bytes: number;
  readonly replaces: boolean;
  /** Present when a `files.write` or a `files.update` met the same bytes in the file. */
  readonly unchanged?: true;
  /** Present when the file replaces one. */
  readonly changes?: Changes;
}
/** Both stage one file; adx writes all staged files after `plan` returns, never on a dry run. */
export interface Files {
  /**
   * For a command that creates something new. An existing file is refused unless the call says
   * `--replace`. A new file gets the mode `0600`, or the `mode` given; a replaced file keeps its mode.
   * In a command that says `replace: 'always'`, the write replaces an existing file without the option.
   * A write whose bytes equal the existing file writes nothing, sets no mode and needs no `--replace`.
   * A link at the target counts as an existing file, wherever it leads; a replace replaces the
   * link itself, never the file it leads to.
   */
  write(file: File, data: string | Uint8Array, options?: { mode?: number }): Written;
  /**
   * For a command whose purpose is to change a file. adx reads the file, up to the limit, and
   * calls `change` with its text. It takes no `--replace`; a missing file is refused, and a link
   * or anything else that is no regular file is `NOT_A_FILE`.
   * A change that answers the same text writes nothing.
   */
  update(file: File, limit: number, change: (old: string) => string): Promise<Written>;
}
/** Only `apply` gets it, and adx never calls `apply` on a dry run. Files are staged in `plan`. */
export interface Act {
  send<S extends z.ZodType>(label: string, request: Request, answer: S): Promise<z.output<S>>;
}
/**
 * How one command uses the tool's global fields: all of them as declared (the default),
 * none (`false`, such as `whoami`), or some made optional (`{ project: 'optional' }`).
 */
export type GlobalUse<G extends Obj> = false | { readonly [K in Field<G>]?: 'optional' };
type Use<T, U> = [U] extends [false] ? {} : Omit<T, keyof U> & Partial<Pick<T, keyof U & keyof T>>;
/** What a caller passes: a command with `global: false` refuses the global fields, so passing one does not compile. */
type UseGiven<T, U> = [U] extends [false] ? { [K in keyof T]?: never } : Use<T, U>;
type GlobalField<G extends Obj, U> = [U] extends [false] ? never : Field<G>;
type All<I extends Obj, G extends Obj, U> = In<I> & Use<In<G>, U>;
type Fields<I extends Obj, G extends Obj, U> = Field<I> | GlobalField<G, U>;
type Out<O, I extends Obj, G extends Obj, U> = Maybe<O | Refused<Fields<I, G, U>>>;
/** The answer of a real run: everything `plan` answered, plus what `apply` returns. */
type Merged<O, A> = [A] extends [void] ? O : O & A;
/** The answer of either run: a dry run lacks what `apply` adds. */
type Either<O, A> = [A] extends [void] ? O : O & Partial<A>;
/** The option names adx reserves on every command. A field of that name would be the same option. */
type Always = 'json' | 'output' | 'help' | 'dryRun' | 'replace';
/** An input compiles only when no field has the name of an option adx gives the command. */
type Free<S extends Obj, Taken extends string> = [Extract<keyof z.output<S>, Taken>] extends [never]
  ? unknown
  : { readonly 'adx gives the command an option of this name': Extract<keyof z.output<S>, Taken> };

declare const builtFor: unique symbol;
declare const realRun: unique symbol;
/** A command as the command table sees it: only the global input it was built for counts. */
export interface Entry<G extends Obj> {
  readonly [builtFor]: (global: G) => G;
}
/**
 * `R` is the answer of a real run, which `next` and `after` get. `L` names the fields with a
 * source in `values`, which a step can list.
 */
export interface Command<
  I extends Obj,
  O,
  G extends Obj = Empty,
  U = {},
  R = O,
  L extends string = never,
> extends Entry<G> {
  /** The words that call the command, such as `ticket list`. The tool that lists it sets them. */
  readonly name: string;
  readonly [realRun]?: R;
  /** A field the step gives a value is not one it can list, so `.lists` of it does not compile. */
  step<K extends keyof (Given<I> & UseGiven<Given<G>, U>) = never>(
    input?: Pick<Partial<Given<I> & UseGiven<Given<G>, U>>, K>,
  ): CommandStep<Given<I> & UseGiven<Given<G>, U>, Exclude<L, K>>;
  invoke(input: Given<I> & UseGiven<Given<G>, U>, options?: InvokeOptions): Promise<Answer<O>>;
}
export interface ListCommand<
  I extends Obj,
  T extends Obj,
  G extends Obj = Empty,
  U = {},
  L extends string = never,
> extends Command<I, Listing<In<T>>, G, U, Listing<In<T>>, L> {
  readonly item: T;
}

// the properties every kind of command shares; `Taken` names the options adx gives the kind
interface Common<I extends Obj, G extends Obj, U, R, Taken extends string, L extends Field<I>> {
  does: string;
  input?: I & Free<I, Taken>;
  example?: Given<I>;
  /** Leave out to take every global field as declared. */
  global?: U;
  values?: Values<I, G, L>;
  check?: (input: All<I, G, U>) => Issue<Fields<I, G, U>>[];
  next?: (out: R, input: All<I, G, U>) => Step[];
}
export interface ReadSpec<
  I extends Obj,
  G extends Obj,
  O,
  U = {},
  S extends z.ZodType = z.ZodType,
  L extends Field<I> = never,
> extends Common<I, G, U, O, Always | (z.ZodType extends S ? never : 'fields'), L> {
  /**
   * The schema of the answer. With it the command takes `--fields`, and `schema` shows the answer.
   * A read that answers a long list or a large document needs it.
   */
  output?: S;
  run: (input: All<I, G, U>, ctx: { refuse: Refuse<Fields<I, G, U>> }) => Out<O, I, G, U>;
  text?: (out: O) => string;
}
export interface ListSpec<
  I extends Obj,
  G extends Obj,
  T extends Obj,
  U = {},
  L extends Field<I> = never,
> extends Common<I, G, U, Listing<In<T>>, Always | 'page' | 'fields', L> {
  item: T;
  key: Field<T>;
  outline: Field<T>[];
  pageSize?: number;
  run: (
    input: All<I, G, U>,
    ctx: { page: Page; refuse: Refuse<Fields<I, G, U>> },
  ) => Out<Listing<In<T>>, I, G, U>;
  text?: (item: In<T>) => string;
}
export interface EffectSpec<
  I extends Obj,
  G extends Obj,
  O,
  A extends object | void,
  U = {},
  L extends Field<I> = never,
> extends Common<I, G, U, Merged<O, A>, Always, L> {
  /**
   * Every effect takes `--replace`. `false` switches the option off, and `schema` does not list it.
   * `'always'` switches it off too, and is for a command that writes derived files, ones the tool
   * builds again from what it stores: every `files.write` of the command replaces an existing file
   * without the option, and `schema` shows it.
   */
  replace?: false | 'always';
  /** Runs every check and stages every file. Its answer is the answer of the dry run. */
  plan: (
    input: All<I, G, U>,
    ctx: { files: Files; refuse: Refuse<Fields<I, G, U>> },
  ) => Out<O, I, G, U>;
  /**
   * Only for a send or another effect that is no file. It returns what the real run adds;
   * adx answers `{ ...planned, ...applied }`.
   */
  apply?: (
    input: All<I, G, U>,
    ctx: { act: Act; planned: O; refuse: Refuse<Fields<I, G, U>> },
  ) => Out<A, I, G, U>;
  /** The call that shows whether a send took effect. adx refuses to start when `apply` stands without it. */
  look?: (input: All<I, G, U>) => Step;
  text?: (out: Either<O, A>) => string;
}

/** The three kinds of command. A command is a value: it runs once a tool lists it in `commands`. */
export interface Kinds<G extends Obj> {
  /** With `output`, `run` must answer what the schema declares. */
  read<
    I extends Obj = Empty,
    S extends z.ZodType = z.ZodType,
    O extends z.output<S> = z.output<S>,
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: ReadSpec<I, G, O, U, S, L>,
  ): Command<I, O, G, U, O, L>;
  list<
    I extends Obj = Empty,
    T extends Obj = Empty,
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: ListSpec<I, G, T, U, L>,
  ): ListCommand<I, T, G, U, L>;
  effect<
    I extends Obj = Empty,
    O = unknown,
    A extends object | void = void,
    const U extends GlobalUse<G> = {},
    L extends Field<I> = never,
  >(
    spec: EffectSpec<I, G, O, A, U, L>,
  ): Command<I, Either<O, A>, G, U, Merged<O, A>, L>;
}
/** For a tool without global input. A tool with one takes the three from its `global(...)`. */
export const read: Kinds<Empty>['read'];
export const list: Kinds<Empty>['list'];
export const effect: Kinds<Empty>['effect'];

/**
 * The input every command of a tool shares, such as `--project`. Its `read`, `list` and `effect`
 * type that input into every handler; the tool takes the same value as its `global`.
 */
export interface Global<G extends Obj> extends Kinds<G> {
  readonly input: G;
}
export function global<G extends Obj>(spec: {
  /** A global field goes to every kind of command, so it takes no name of an option of any kind. */
  input: G & Free<G, Always | 'page' | 'fields'>;
  example: Given<G>;
  /**
   * Every source but `keyOf` and `detailOf`: a list is made before the global input, so no tool
   * with one lists it.
   */
  values?: { [F in Field<G>]?: Source<In<G>> | Fresh<In<G>> };
}): Global<G>;

/** The command table: a key is one word of the call, and a nested table is a group. */
export interface Commands<G extends Obj> {
  readonly [word: string]: Entry<G> | Commands<G>;
}
declare const follows: unique symbol;
export interface After<G extends Obj> {
  readonly [follows]: (global: G) => G;
}
/**
 * Next steps for a command, given where the tool is put together. They follow the steps of the
 * command's own `next`. For a step to a command that the command's own folder does not import.
 */
export function after<I extends Obj, O, G extends Obj, U, R>(
  command: Command<I, O, G, U, R>,
  next: (out: R, input: All<I, G, U>) => Step[],
): After<G>;
/** The same steps after each command of a list. `next` must fit every command of the list. */
export function after<const C extends readonly [AnyCommand, ...AnyCommand[]]>(
  commands: C,
  next: (out: RealOf<C[number]>, input: InputOf<C[number]>) => Step[],
): After<GlobalOf<C[number]>>;
type AnyCommand = Command<any, any, any, any, any>;
type RealOf<C> = C extends Command<any, any, any, any, infer R> ? R : never;
type InputOf<C> = C extends Command<infer I, any, infer G, infer U, any> ? All<I, G, U> : never;
type GlobalOf<C> = C extends Entry<infer G extends Obj> ? G : never;

declare const helps: unique symbol;
export interface Hint {
  readonly [helps]: Code;
}
/**
 * The command that helps with a code, given where the tool is put together. adx adds it to every
 * issue of that code that has no command of its own. For a command that the folder of the code does
 * not import. The step names a command, so a step from `tell` does not compile.
 */
export function hint(code: Code, step: () => CommandStep<any>): Hint;

declare const rootsOf: unique symbol;
/** `N` names the tool's roots, so the seed of the test kit takes only those. */
export interface Tool<N extends string = string> {
  /**
   * Runs one call. It is the outermost function: a refusal that reaches it is answered by its
   * kind, and any other error once, here, as a bug with exit code 2. It never rejects.
   */
  main(): Promise<void>;
  readonly [rootsOf]?: N;
}
export interface ToolSpec<G extends Obj, N extends string = string> {
  name: string;
  /** A token of RFC 9110, such as `1.2.0`, since `user-agent` names it; else `DECLARATION`. */
  version: string;
  does: string;
  /**
   * The name of the agent skill, which lies where Claude Code looks for it:
   * `~/.claude/skills/<name>/SKILL.md`, put there by the tool's own install. The tool never opens
   * the file; the start answer shows the name, and the test kit checks that it is a skill.
   */
  skill?: string;
  roots?: (Root & { readonly name: N })[];
  remotes?: Remote[];
  /** Every program the tool runs; adx runs no other, and `schema` lists them. */
  programs?: Program[];
  /** Every kind of data the tool keeps, so `schema` shows its format number and the test kit checks it. */
  stored?: Stored<any, any>[];
  /** Leave out for a tool whose commands share no input. */
  global?: Global<G>;
  /** Every command of the tool. A command built for another global input does not compile here. */
  commands: Commands<NoInfer<G>>;
  /**
   * Schemas a caller writes and no command takes whole, each under the word that names it.
   * `schema` lists the names, `schema <name>` prints one, and a `SCHEMA` issue inside one names
   * that call.
   */
  shapes?: { readonly [name: string]: z.ZodType };
  /** Steps `after` a command, for the steps that cross folders. */
  next?: After<NoInfer<G>>[];
  /** The command of a `hint` for a code, for the hints that cross folders. */
  hints?: Hint[];
  /** The first steps of the start answer (the tool called alone). */
  start?: () => Maybe<Step[]>;
}
export function tool<G extends Obj = Empty, N extends string = never>(
  spec: ToolSpec<G, N>,
): Tool<N>;
