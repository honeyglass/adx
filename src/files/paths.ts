/**
 * Where a path of a root leads, checked where the file is opened: the security boundary of files.
 *
 * Found, found: what a read finds at a path, every part below the root taken as it stands.
 * Target, target: where a write puts a file, and the folders it makes first.
 * kindIssue: the issue of a path of the input that names the wrong kind of entry.
 * noFile, noFolder: the issue of an entry that is not the kind a use takes, saying what it is.
 * cleaned: a path as adx shows it, relative to its root.
 * openedOrThrown: a result, or its issue thrown as a refusal.
 * checked: a read of the disk, its system error answered as a refusal.
 *
 * A path may open only what lies below the real folder of its root. The folder of the root is
 * found by its real place; below it no part is followed: each is taken as it stands, so a folder
 * on the way must be a folder and a link anywhere is what stands there, for a read and for a write
 * alike. `..` and an absolute path are refused by their form, and no link can lead a path out of
 * the root. A root that is not there yet holds nothing.
 *
 * @example const at = openedOrThrown(found(home, 'friends/ada.json'));
 */
import { shown, trySync$ } from '@honeyglass/utils/ts';
import {
  fileNotFound,
  Issue,
  notAFile,
  notAFolder,
  NOTHING_CHANGED,
  pathOutside,
  Refused,
  refusedOf,
  refusedWith,
  schemaFailed,
} from '../core/index.ts';
import type { Entry, Root } from '../core/index.ts';
import { NAME_BYTES } from './limits.ts';
import { located } from './located.ts';

/** `path` is undefined when nothing stands there; it lies in the real folder, its end not followed. */
export type Found = { rel: string; path: string; entry: Entry } | { rel: string; path: undefined };

/** `entry` is what the write replaces; `folders` the folders it makes first, from the top down. */
export type Target = {
  rel: string;
  path: string;
  entry: 'file' | 'link' | undefined;
  folders: string[];
};

/**
 * @param root - the root of the path
 * @param rel - the path as the caller or the author wrote it
 * @returns what stands there, or PATH_OUTSIDE, or NOT_A_FOLDER for a way through what is no folder
 * @throws a refusal of a root that is not there, or of a system error
 */
export function found(root: Root, rel: string): Found | Issue {
  return checked(() => {
    const parts = partsOf(rel);
    if (parts === undefined) return outside(root, rel);
    const long = tooLong(rel, parts);
    if (long !== undefined) return long;
    const at = { rel: parts.join('/') || '.' };
    const { disk } = located();
    const folder = located().folderOf(root).folder;
    const realRoot = disk.real(folder);
    const name = parts.at(-1);
    if (realRoot === undefined) return { ...at, path: undefined };
    if (name === undefined)
      return { ...at, path: realRoot, entry: disk.entry(realRoot) ?? 'other' };
    const way = wayOf(root, rel, realRoot, parts);
    if (way instanceof Issue) return way;
    if (way.depth < parts.length - 1) return { ...at, path: undefined };
    const path = disk.join(way.base, name);
    const entry = disk.entry(path);
    return entry === undefined ? { ...at, path: undefined } : { ...at, path, entry };
  });
}

/**
 * @param root - the root of the path
 * @param rel - the path of the file to write
 * @returns the place of the file, or PATH_OUTSIDE, NOT_A_FOLDER or NOT_A_FILE
 * @throws a refusal of a root that is not there, or of a system error
 */
export function target(root: Root, rel: string): Target | Issue {
  return checked(() => {
    const parts = partsOf(rel);
    if (parts === undefined) return outside(root, rel);
    if (parts.length === 0) return notAFile.issue(`${shown(rel)} is the folder of the root`);
    const long = tooLong(rel, parts);
    if (long !== undefined) return long;
    const { disk } = located();
    const folder = located().folderOf(root).folder;
    const realRoot = disk.real(folder);
    if (realRoot === undefined) {
      const folders = [...missingAbove(folder), ...below(folder, parts.slice(0, -1))];
      return {
        rel: parts.join('/'),
        path: disk.join(folder, parts.join('/')),
        entry: undefined,
        folders,
      };
    }
    const way = wayOf(root, rel, realRoot, parts);
    if (way instanceof Issue) return way;
    const folders = below(way.base, parts.slice(way.depth, -1));
    const path = disk.join(way.base, parts.slice(way.depth).join('/'));
    const entry = folders.length === 0 ? disk.entry(path) : undefined;
    if (entry === 'folder' || entry === 'other') return noFile(rel, entry);
    return { rel: parts.join('/'), path, entry, folders };
  });
}

/**
 * @param root - the root of the path
 * @param rel - a path of the input
 * @param kind - what the field takes: a file to read, a file to write, or a folder
 * @returns the issue of the path, or undefined when it names what the field takes
 */
export function kindIssue(root: Root, rel: string, kind: 'in' | 'out' | 'dir') {
  if (kind === 'out') {
    const to = target(root, rel);
    return to instanceof Issue ? to : undefined;
  }
  const at = found(root, rel);
  if (at instanceof Issue) return at;
  if (at.path === undefined) {
    return fileNotFound.issue(`${shown(rel)} is not in the root ${root.name}`);
  }
  if (kind === 'dir' && at.entry !== 'folder') return noFolder(rel, at.entry);
  if (kind === 'in' && at.entry !== 'file') return noFile(rel, at.entry);
  return undefined;
}

/**
 * @param rel - the path as the caller or the author wrote it
 * @param entry - what stands there instead of a regular file
 * @returns NOT_A_FILE, its message naming what stands there
 */
export const noFile = (rel: string, entry: Entry) =>
  notAFile.issue(`${shown(rel)} is ${ENTRIES[entry]}, not a regular file`);

/**
 * @param rel - the path as the caller or the author wrote it
 * @param entry - what stands there instead of a folder
 * @returns NOT_A_FOLDER, its message naming what stands there
 */
export const noFolder = (rel: string, entry: Entry) =>
  notAFolder.issue(`${shown(rel)} is ${ENTRIES[entry]}, not a folder`);

/** What an entry is called in a message; `other` is a pipe, a socket or a device. */
const ENTRIES: Record<Entry, string> = {
  file: 'a file',
  folder: 'a folder',
  link: 'a link',
  other: 'a special file',
};

/**
 * @param at - what a function of this file answered
 * @returns the result
 * @throws its issue as a refusal; nothing was changed, since files change only after plan
 */
export function openedOrThrown<T>(at: T | Issue): T {
  if (at instanceof Issue) throw refusedWith([at], NOTHING_CHANGED);
  return at;
}

/**
 * A system error of the disk, such as a folder without the right to read it, is the person's.
 *
 * @param work - reads of the disk before anything is written
 * @returns what the work answers
 * @throws its refusal as it came, and any other error as a refusal that changed nothing
 */
export function checked<T>(work: () => T): T {
  const { data, error } = trySync$(work);
  if (error === null) return data;
  if (error instanceof Refused) throw error;
  throw refusedOf(error, NOTHING_CHANGED);
}

/**
 * NUL is refused beside the property the opening checks, the real path inside the root: a
 * definition, from POSIX, where NUL ends every path, so the parts read here would not be the
 * parts the disk opens. A backslash is a sign of a name, as POSIX reads one.
 *
 * @param rel - a path relative to its root, with `/` between its parts
 * @returns its parts without `.` and empty ones, `..` taken back; undefined for an absolute
 * path, one that climbs above its root, and one that holds a NUL
 */
function partsOf(rel: string): string[] | undefined {
  if (rel.startsWith('/') || rel.includes('\0')) return undefined;
  const parts: string[] = [];
  for (const part of rel.split('/')) {
    if (part === '' || part === '.') continue;
    if (part !== '..') parts.push(part);
    else if (parts.pop() === undefined) return undefined;
  }
  return parts;
}

/**
 * @param rel - a path relative to its root
 * @returns the path cleaned, `.` and empty parts left out and `..` taken back, or the path as
 * written when it leaves its root, so its issue names it
 */
export function cleaned(rel: string) {
  const parts = partsOf(rel);
  return parts === undefined ? rel : parts.join('/') || '.';
}

// A name longer than a file system holds fails the rename of the real run, after the dry run
// passed, so the plan refuses it: the agent can pick a shorter one.
function tooLong(rel: string, parts: readonly string[]) {
  const { disk } = located();
  const long = parts.find(part => disk.encode(part).length > NAME_BYTES);
  if (long === undefined) return undefined;
  return schemaFailed.issue(`${shown(rel)} holds a name of more than ${NAME_BYTES} bytes`);
}

const outside = (root: Root, rel: string) =>
  pathOutside.issue(`${shown(rel)} leads out of the root ${root.name}`);

/**
 * Each folder on the way is taken as it stands, from the real folder of the root down, and never
 * followed: a folder goes on, nothing ends the way, and anything else is no folder, a link too,
 * wherever it leads. So a path that passes leads to no place outside the root.
 *
 * @param root - the root of the path
 * @param rel - the path as the caller or the author wrote it
 * @param realRoot - the real folder of the root
 * @param parts - the parts of the path, at least one
 * @returns the deepest folder of the way that stands, and how many parts lead to it; or
 * NOT_A_FOLDER for an entry on the way that is no folder
 */
function wayOf(root: Root, rel: string, realRoot: string, parts: readonly string[]) {
  const { disk } = located();
  const top = disk.entry(realRoot) ?? 'other';
  if (top !== 'folder') {
    return notAFolder.issue(`the folder of the root ${root.name} is ${ENTRIES[top]}, not a folder`);
  }
  let base = realRoot;
  for (const [depth, part] of parts.slice(0, -1).entries()) {
    const next = disk.join(base, part);
    const entry = disk.entry(next);
    if (entry === undefined) return { base, depth };
    if (entry !== 'folder') return through(rel, parts.slice(0, depth + 1), entry);
    base = next;
  }
  return { base, depth: parts.length - 1 };
}

const through = (rel: string, way: readonly string[], entry: Entry) =>
  notAFolder.issue(
    `${shown(rel)} goes through ${shown(way.join('/'))}, which is ${ENTRIES[entry]}, not a folder`,
  );

// The folders of the path below a folder, each one deeper, from the top down.
function below(folder: string, parts: readonly string[]) {
  const { disk } = located();
  return parts.map((_, i) => disk.join(folder, parts.slice(0, i + 1).join('/')));
}

// A root that is not there, and every folder above it that is not there either, from the top.
function missingAbove(folder: string): string[] {
  const { disk } = located();
  const parent = disk.parent(folder);
  if (parent === folder || disk.real(parent) !== undefined) return [folder];
  return [...missingAbove(parent), folder];
}
