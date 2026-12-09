/**
 * Where a path of a root leads, checked where the file is opened: the security boundary of files.
 *
 * Found, found: what a read finds at a path, every part below the root taken as it stands.
 * Target, target: where a write puts a file, and the directories it makes first.
 * kindIssue: the issue of a path of the input that names the wrong kind of entry.
 * notFound, noFile, noDirectory: the issue of a file that is not there, and of an entry that is not
 * the kind a use takes, saying what it is.
 * cleaned, chosenRel: a path as adx shows it, relative to its root, an absolute one too.
 * writeIssue: the refusal of a write whose path, as written, ends in a link outside its root.
 * rootIn, absoluteIn: the root of a field of several roots that a path lies in, and a path of a
 * root from `/`, as a step names one.
 * openedOrThrown: a result, or its issue thrown as a refusal.
 * checked: a read of the disk, its system error answered as a refusal.
 *
 * A path may open only what lies below the real directory of its root. The directory of the root is
 * found by its real place; below it no part is followed: each is taken as it stands, so a directory
 * on the way must be a directory and a link anywhere is what stands there, for a read and for a write
 * alike. `..` above the root is refused by its form, and no link can lead a path out of the root.
 * An absolute path is refused by its form too, but for a path the caller chose: its way is
 * followed, link by link, until it enters the real directory of its root, and goes on from there as
 * the path below it. A root that is not there yet holds nothing.
 *
 * @example const at = openedOrThrown(found(home, 'friends/ada.json', 'The friend friends/ada.json'));
 */
import { shown, trySync$ } from '@honeyglass/utils/ts';
import {
  atRoot,
  fileNotFound,
  invalidInput,
  Issue,
  notAFile,
  notADirectory,
  NOTHING_CHANGED,
  pathOutside,
  Refused,
  refusedOf,
  refusedWith,
  systemRefused,
} from '../core/index.ts';
import type { Entry, Root } from '../core/index.ts';
import { NAME_BYTES } from './limits.ts';
import { located, running } from './located.ts';

/** `path` is undefined when nothing stands there; it lies in the real directory, its end not followed. */
export type Found = { rel: string; path: string; entry: Entry } | { rel: string; path: undefined };

/** `entry` is what the write replaces; `directories` the directories it makes first, from the top down. */
export type Target = {
  rel: string;
  path: string;
  entry: 'file' | 'link' | undefined;
  directories: string[];
};

/**
 * @param root - the root of the path
 * @param rel - the path as the caller or the author wrote it
 * @param name - the path as a message names it, such as "The CV cvs/jane.json"
 * @param chosen - whether the caller chose the path, which may then be absolute
 * @returns what stands there, or PATH_OUTSIDE, or NOT_A_DIRECTORY for a way through what is no directory
 * @throws a refusal of a root that is not there, or of a system error
 */
export function found(root: Root, rel: string, name: string, chosen: boolean): Found | Issue {
  return checked(() => {
    const parts = partsIn(root, rel, chosen, false);
    if (parts === LOOPED) return looped(name);
    if (parts === undefined) return outside(root, name);
    const long = tooLong(name, parts);
    if (long !== undefined) return long;
    const at = { rel: parts.join('/') || '.' };
    const { disk } = located();
    const directory = located().directoryOf(root).directory;
    const realRoot = disk.real(directory);
    const last = parts.at(-1);
    if (realRoot === undefined) return { ...at, path: undefined };
    if (last === undefined)
      return { ...at, path: realRoot, entry: disk.entry(realRoot) ?? 'other' };
    const way = wayOf(root, name, realRoot, parts);
    if (way instanceof Issue) return way;
    if (way.depth < parts.length - 1) return { ...at, path: undefined };
    const path = disk.join(way.base, last);
    const entry = disk.entry(path);
    return entry === undefined ? { ...at, path: undefined } : { ...at, path, entry };
  });
}

/**
 * @param root - the root of the path
 * @param rel - the path of the file to write
 * @param name - the path as a message names it
 * @param chosen - whether the caller chose the path, which may then be absolute
 * @returns the place of the file, or PATH_OUTSIDE, NOT_A_DIRECTORY or NOT_A_FILE
 * @throws a refusal of a root that is not there, or of a system error
 */
export function target(root: Root, rel: string, name: string, chosen: boolean): Target | Issue {
  return checked(() => {
    const parts = partsIn(root, rel, chosen, true);
    if (parts === LOOPED) return looped(name);
    if (parts === undefined) return outside(root, name);
    if (parts.length === 0) return notAFile.issue(`${name} is the directory of the root`);
    const long = tooLong(name, parts);
    if (long !== undefined) return long;
    const { disk } = located();
    const directory = located().directoryOf(root).directory;
    const realRoot = disk.real(directory);
    if (realRoot === undefined) {
      const directories = [...missingAbove(directory), ...below(directory, parts.slice(0, -1))];
      return {
        rel: parts.join('/'),
        path: disk.join(directory, parts.join('/')),
        entry: undefined,
        directories,
      };
    }
    const way = wayOf(root, name, realRoot, parts);
    if (way instanceof Issue) return way;
    const directories = below(way.base, parts.slice(way.depth, -1));
    const path = disk.join(way.base, parts.slice(way.depth).join('/'));
    const entry = directories.length === 0 ? disk.entry(path) : undefined;
    if (entry === 'directory' || entry === 'other') return noFile(name, entry);
    return { rel: parts.join('/'), path, entry, directories };
  });
}

/**
 * @param root - the root of the path
 * @param rel - a path of the input
 * @param kind - what the field takes: a file to read, a file to write, or a directory
 * @param name - the path as a message names it
 * @returns the issue of the path, or undefined when it names what the field takes
 */
export function kindIssue(root: Root, rel: string, kind: 'in' | 'out' | 'dir', name: string) {
  if (kind === 'out') {
    const to = target(root, rel, name, true);
    return to instanceof Issue ? to : undefined;
  }
  const at = found(root, rel, name, true);
  if (at instanceof Issue) return at;
  if (at.path === undefined) return notFound(root, name);
  if (kind === 'dir' && at.entry !== 'directory') return noDirectory(name, at.entry);
  if (kind === 'in' && at.entry !== 'file') return noFile(name, at.entry);
  return undefined;
}

/**
 * @param root - the root of the path
 * @param name - the path as a message names it
 * @returns FILE_NOT_FOUND, its message naming the root
 */
export const notFound = (root: Root, name: string) =>
  fileNotFound.issue(`${name} is not in the root ${root.name}`);

/**
 * @param name - the path as a message names it
 * @param entry - what stands there instead of a regular file
 * @returns NOT_A_FILE, its message naming what stands there
 */
export const noFile = (name: string, entry: Entry) =>
  notAFile.issue(`${name} is ${ENTRIES[entry]}, not a regular file`);

/**
 * @param name - the path as a message names it
 * @param entry - what stands there instead of a directory
 * @returns NOT_A_DIRECTORY, its message naming what stands there
 */
export const noDirectory = (name: string, entry: Entry) =>
  notADirectory.issue(`${name} is ${ENTRIES[entry]}, not a directory`);

/** What an entry is called in a message; `other` is a pipe, a socket or a device. */
const ENTRIES: Record<Entry, string> = {
  file: 'a file',
  directory: 'a directory',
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
 * A system error of the disk, such as a directory without the right to read it, is the person's.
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
 * An absolute path the caller chose, as adx names it: relative to its root, as every other path
 * of the root. Only naming: the path is checked where it is opened, and this relative form leads
 * to the same place. It stays as written while no call runs, for a path outside the root, and
 * when the disk refuses the way, so the check names the refusal.
 *
 * @param root - the root of the path
 * @param rel - the path as the caller wrote it
 * @param write - whether the path is the target of a write, which follows no link at its end
 * @returns the path relative to the root, or as written
 */
export function chosenRel(root: Root, rel: string, write: boolean) {
  const call = running();
  if (call === undefined || call.disk.isAbsolute(rel) === false) return rel;
  const parts = trySync$(() => partsIn(root, rel, true, write));
  if (parts.error !== null || parts.data === undefined || parts.data === LOOPED) return rel;
  return parts.data.join('/') || '.';
}

/**
 * A field of several roots: a relative path counts from the first root, as for a field of one,
 * and one whose `..` leads out of it is taken from the real place of its directory, as an absolute
 * path, so `..` steps where the system steps and the path may lead into a later root. An
 * absolute path belongs to the first root its way leads into, by the walk every absolute path
 * takes, with its rules for links. While no call runs, or when the path lies in none, the first
 * root takes it, whose use then refuses it.
 *
 * @param roots - the roots of the field, in their order
 * @param rel - the path as the caller wrote it
 * @returns the root the path lies in, with the path for it; 'unplaced' for a `..` out of a first
 * root the call has no directory for, whose refusal its use answers; undefined for a path in none
 */
export function rootIn(roots: readonly [Root, ...Root[]], rel: string) {
  const call = running();
  const [first, ...later] = roots;
  if (call === undefined) return { root: first, path: rel };
  if (call.disk.isAbsolute(rel)) return foundIn(roots, rel);
  if (isIn(first, rel)) return { root: first, path: rel };
  const directory = trySync$(() => realOf(call.directoryOf(first).directory));
  if (directory.error !== null) return 'unplaced';
  // the parts as written below the real directory, so the walk takes `..` from there
  return foundIn(later, `${directory.data}/${rel}`);
}

const foundIn = (roots: readonly Root[], path: string) => {
  const root = roots.find(each => isIn(each, path));
  return root === undefined ? undefined : { root, path };
};

// A root whose directory the call cannot read takes no path here: its own use names why.
function isIn(root: Root, rel: string) {
  const parts = trySync$(() => partsIn(root, rel, true, false));
  return parts.error === null && Array.isArray(parts.data);
}

/**
 * @param root - the root of the path
 * @param rel - the path relative to the root
 * @returns the path from `/` through the directory of the root, or undefined while no call runs or
 * when the call cannot find the directory
 */
export function absoluteIn(root: Root, rel: string) {
  const call = running();
  if (call === undefined) return undefined;
  const directory = trySync$(() => call.directoryOf(root).directory);
  return directory.error === null ? call.disk.join(directory.data, rel) : undefined;
}

/**
 * A write follows no link at its end, whatever field named the file, so the path as the caller
 * wrote it is walked again as a write, at the write.
 *
 * @param root - the root of the path
 * @param rel - the path as the caller wrote it
 * @param name - the path as a message names it
 * @returns PATH_OUTSIDE when that way does not lead into the root, else undefined
 * @throws a refusal of a system error on the way
 */
export function writeIssue(root: Root, rel: string, name: string) {
  return checked(() => {
    if (located().disk.isAbsolute(rel) === false) return undefined;
    const parts = partsIn(root, rel, true, true);
    if (parts === LOOPED) return looped(name);
    return parts === undefined ? outside(root, name) : undefined;
  });
}

/**
 * Below the directory of the root no part is followed, as for a relative path. An absolute path the
 * caller chose finds its way into the root first: see wayIn.
 *
 * @param root - the root of the path
 * @param rel - the path as written, relative to its root, or absolute for a path the caller chose
 * @param chosen - whether the caller chose the path
 * @param write - whether the path is the target of a write
 * @returns its parts below the real directory of the root, or undefined for a path outside it
 */
function partsIn(root: Root, rel: string, chosen: boolean, write: boolean) {
  const { disk } = located();
  if (chosen === false || disk.isAbsolute(rel) === false || rel.includes('\0')) {
    return partsOf(rel);
  }
  const directory = located().directoryOf(root).directory;
  const base = disk.real(directory);
  // A root that is not there yet holds nothing, so no link can stand below it.
  if (base === undefined) {
    const place = realOf(rel);
    const start = realOf(directory);
    return disk.within(place, start) ? partsOf(disk.relative(start, place)) : undefined;
  }
  return wayIn(rel, base, write);
}

/**
 * The most links the walk into a root follows: SYMLOOP_MAX of POSIX, `<limits.h>`, a definition.
 * Systems set it themselves, 32 on macOS and 40 on Linux; the walk takes the smaller, so it never
 * takes a way that one of them refuses.
 */
const SYMLOOP_MAX = 32;

/** A way that follows more links than SYMLOOP_MAX, as the system says ELOOP. */
const LOOPED = Symbol('looped');

const looped = (name: string) =>
  systemRefused.issue(`${name} leads through more than ${SYMLOOP_MAX} links`);

/**
 * The way in is walked one part at a time from `/`, as the system resolves a path: a directory goes
 * on, `..` goes up to the parent of the real directory reached, and a link is replaced by the path it
 * holds, read against its directory. The first directory reached inside the real directory of the root
 * ends the walk: from there every part is taken as it stands, the parts a link held included, so
 * no link below the root is followed. A write follows no link at its end: that link stands
 * outside the root, where nothing is written. The walk counts the links it follows, never resolves
 * one whole, and takes each part once: the parts wait on a stack, the last on top, and a link
 * puts the parts it holds on top.
 *
 * @param rel - an absolute path
 * @param base - the real directory of the root
 * @param write - whether the path is the target of a write
 * @returns its parts below the root, LOOPED, or undefined for a way that does not enter it
 */
function wayIn(rel: string, base: string, write: boolean) {
  const { disk } = located();
  const rest = rel.split('/').reverse();
  let at = '/';
  let links = 0;
  for (;;) {
    if (disk.within(at, base)) {
      const below = [disk.relative(base, at), ...rest.reverse()];
      return partsOf(below.filter(name => name !== '').join('/'));
    }
    const name = rest.pop();
    if (name === undefined) return undefined;
    if (name === '' || name === '.') continue;
    if (name === '..') {
      at = disk.parent(at);
      continue;
    }
    const next = disk.join(at, name);
    const entry = disk.entry(next);
    if (entry === undefined) return undefined;
    // The real place of what is no link: a file system that folds case answers the stored case.
    if (entry !== 'link') {
      at = disk.real(next) ?? next;
      continue;
    }
    if (write && rest.every(part => part === '' || part === '.')) return undefined;
    links += 1;
    if (links > SYMLOOP_MAX) return LOOPED;
    const held = disk.readLink(next);
    if (disk.isAbsolute(held)) at = '/';
    rest.push(...held.split('/').reverse());
  }
}

// Every link followed in the part of the path that stands; the rest as written below it.
function realOf(path: string): string {
  const { disk } = located();
  const real = disk.real(path);
  if (real !== undefined) return real;
  const parent = disk.parent(path);
  return parent === path ? path : disk.join(realOf(parent), disk.relative(parent, path));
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
function tooLong(name: string, parts: readonly string[]) {
  const { disk } = located();
  const long = parts.find(part => disk.encode(part).length > NAME_BYTES);
  if (long === undefined) return undefined;
  return invalidInput.issue(`${name} holds a name of more than ${NAME_BYTES} bytes`);
}

const outside = (root: Root, name: string) =>
  pathOutside.issue(`${name} leads out of the root ${root.name}`);

/**
 * Each directory on the way is taken as it stands, from the real directory of the root down, and never
 * followed: a directory goes on, nothing ends the way, and anything else is no directory, a link too,
 * wherever it leads. So a path that passes leads to no place outside the root. The directory of the
 * root that is no directory stands at the root, whatever path led there.
 *
 * @param root - the root of the path
 * @param name - the path as a message names it
 * @param realRoot - the real directory of the root
 * @param parts - the parts of the path, at least one
 * @returns the deepest directory of the way that stands, and how many parts lead to it; or
 * NOT_A_DIRECTORY for an entry on the way that is no directory
 */
function wayOf(root: Root, name: string, realRoot: string, parts: readonly string[]) {
  const { disk } = located();
  const top = disk.entry(realRoot) ?? 'other';
  if (top !== 'directory') {
    const issue = notADirectory.issue(
      `the directory of the root ${root.name} is ${ENTRIES[top]}, not a directory`,
    );
    return atRoot(issue, root);
  }
  let base = realRoot;
  for (const [depth, part] of parts.slice(0, -1).entries()) {
    const next = disk.join(base, part);
    const entry = disk.entry(next);
    if (entry === undefined) return { base, depth };
    if (entry !== 'directory') return through(name, parts.slice(0, depth + 1), entry);
    base = next;
  }
  return { base, depth: parts.length - 1 };
}

const through = (name: string, way: readonly string[], entry: Entry) =>
  notADirectory.issue(
    `${name} goes through ${shown(way.join('/'))}, which is ${ENTRIES[entry]}, not a directory`,
  );

// The directories of the path below a directory, each one deeper, from the top down.
function below(directory: string, parts: readonly string[]) {
  const { disk } = located();
  return parts.map((_, i) => disk.join(directory, parts.slice(0, i + 1).join('/')));
}

// A root that is not there, and every directory above it that is not there either, from the top.
function missingAbove(directory: string): string[] {
  const { disk } = located();
  const parent = disk.parent(directory);
  if (parent === directory || disk.real(parent) !== undefined) return [directory];
  return [...missingAbove(parent), directory];
}
