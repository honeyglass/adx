/**
 * The types of roots and files, and the ports to them.
 *
 * File, Dir, Root, RootSource: a file, a directory and a root as a handler reads them.
 * RemoteFile: the bytes at an https URL a field named, read through a public remote.
 * Stored: a kind of stored data, as File.json takes it; stored/ makes it.
 * Changes, FileWriter: what a write changes, as Written of files.schema.ts holds it, and the
 * writes of a plan.
 * Writer: the writes of one call, which the tool hands a command: the check of the paths its
 * input names, the files of its plan, and the commit after it.
 * shownAs, shownPathOf: a file or directory adx made, by its path as adx shows it, and that path.
 * RootOption, movable: a root of the tool by its name, and the roots a call can move.
 *
 * The types stand in core/, since command/ types the plan of an effect with FileWriter, and
 * files/ makes the values. movable stands here too, since command/ gives each command the option
 * of a root and tool/ reads the tokens by them.
 *
 * @example const written: Written = files.write(file, text);
 */
import type { Checked, Schema } from './command.schema.ts';
import type { Written } from './files.schema.ts';
import type { Issue } from './issue.ts';
import type { LinkedDir } from './program.ts';

export interface Stored<Current, Oldest = Current> {
  readonly name: string;
  readonly version: number;
  migrate<FormatSchema extends Schema>(
    version: number,
    schema: FormatSchema,
    up: (old: Checked<FormatSchema>) => Oldest,
  ): Stored<Current, Checked<FormatSchema>>;
  stringify(value: Current): string;
  parse(text: string): Current;
}

export interface File {
  readonly path: string;
  /**
   * The path as the caller typed it, for a path field; as the author wrote it, for root.file();
   * relative to the root, as for `path`, for an entry a list or a walk found.
   */
  readonly typed: string;
  readonly exists: boolean;
  text(limit: number): Promise<string>;
  bytes(limit: number): Promise<Uint8Array>;
  json<Current>(limit: number, schema: Stored<Current, any>): Promise<Current>;
  json<FileSchema extends Schema>(limit: number, schema: FileSchema): Promise<Checked<FileSchema>>;
}

/**
 * Whether anything stands at a URL takes a request, so a remote file has no `exists`; adx reads
 * it at the first read, and each read sends again.
 */
export interface RemoteFile {
  /** The URL as the WHATWG parser writes it, without its fragment, which is never sent. */
  readonly url: string;
  /** The URL as the caller typed it. */
  readonly typed: string;
  text(limit: number): Promise<string>;
  bytes(limit: number): Promise<Uint8Array>;
}

export interface Dir {
  readonly path: string;
  walk(suffix?: string): AsyncIterable<File>;
}

/**
 * `ReadOnly` says whether adx stages no write into the root: true for a root made with
 * `readOnly: true`, false for any other, and `Root` alone is either. Only `dir` reads it: a run
 * of a program links in a directory of a root that only reads, and no other, so a run cannot change
 * the tool's data past adx. `out`: each form passes for `Root`, and `Root` passes for neither.
 */
export interface Root<out ReadOnly extends boolean = boolean> {
  readonly name: string;
  /**
   * A file of the root, found only when it is used. Its refusals stand at `at`, a field of the
   * command or the file's own root, and without `at` at the root itself; its messages name it by
   * `label`.
   */
  file(path: string, options: { at?: string | Root; label: string }): File;
  /** Each entry of a directory of the root whose name ends in the suffix, placed as for `file`. */
  list(
    dir: string,
    suffix: string,
    options: { at?: string | Root; label: string },
  ): Promise<(File & { stem: string })[]>;
  /** A directory of the root, for a run of a program to link in; nothing is looked up until then. */
  dir(path: string): LinkedDir<ReadOnly>;
}

declare const sourceOf: unique symbol;
/**
 * Where a root lies, made by envDir, marker or cwd. The brand exists on the type level only, so a
 * string, the fixed path of a root that only reads, is no source.
 */
export interface RootSource {
  readonly [sourceOf]?: never;
}

export type Changes = NonNullable<Written['changes']>;

export interface FileWriter {
  write(file: File, data: string | Uint8Array, options?: { mode?: number }): Written;
  update(file: File, limit: number, change: (old: string) => string): Promise<Written>;
}

const paths = new WeakMap<object, string>();

/**
 * Marks a file or directory adx made, so a step writes its path as the next call finds it: cleaned
 * and relative to its root, or, for a field of several roots, from `/`.
 */
export const shownAs = (handle: File | Dir, path: string) => void paths.set(handle, path);

/** @returns the path of a file or directory adx made, or undefined for any other value */
export const shownPathOf = (value: unknown) =>
  typeof value === 'object' && value !== null ? paths.get(value) : undefined;

/** A root of the tool; one with a variable the call can also move with an option of its name. */
export type RootOption = { name: string; variable?: string };

/**
 * A root from envDir has a variable, and only such a root takes an option of its name.
 *
 * @param roots - each root of a tool by its name, with its variable when it has one
 * @returns each root a call can move, with its variable
 */
export const movable = (roots: readonly RootOption[]) =>
  roots.flatMap(({ name, variable }) => (variable === undefined ? [] : [{ name, variable }]));

export interface Writer {
  /**
   * One issue per path of the input that leaves its root or names the wrong kind of entry, and
   * per address of a remote file that its remote does not read.
   */
  paths(input: unknown): Promise<Issue[]>;
  readonly files: FileWriter;
  /** How many writes the plan staged with files.write; with none, the call refuses --replace. */
  readonly writes: number;
  /** How many files the plan staged, by write and by update. */
  readonly staged: number;
  /** Writes every staged file, all or none; a refusal of a failed write says what it left. */
  commit(): Promise<void>;
  /** Each file the commit wrote, by its path in its root; none before it ended. */
  written(): readonly string[];
}
