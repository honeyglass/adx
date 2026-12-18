/**
 * The file system of the call, as node:fs, node:path and node:url give it.
 *
 * disk: the port files/ reads and writes through.
 *
 * Every call is synchronous, as the commit of a call is: a write that is cut by a signal stops
 * between two calls, never inside one. A missing path answers undefined, where Node's error says
 * ENOENT or ENOTDIR; any other system error is thrown as Node raised it, with its syscall, path
 * and code, so the caller keeps it as the cause. fileURLToPath answers undefined for a URL that
 * names no path, where Node's throws. A read opens with O_NOFOLLOW, so it never opens
 * a link, and a temporary file is created with O_EXCL beside its target, so the rename stays on
 * one file system.
 *
 * @example const bytes = disk.read('/home/ada/.hello/friends/ada.json', 65_536);
 */
import { randomUUID } from 'node:crypto';
import process from 'node:process';
import {
  closeSync,
  constants,
  fchmodSync,
  fstatSync,
  fsyncSync,
  lstatSync,
  type Stats,
  mkdirSync,
  openSync,
  readdirSync,
  readlinkSync,
  readSync,
  realpathSync,
  renameSync,
  rmdirSync,
  rmSync,
  statSync,
  writeSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { trySync$ } from '@honeyglass/utils/ts';
import type { Disk } from '#core';
import { CHUNK_BYTES, MISSING_ERRORS } from './limits.ts';

export const disk: Disk = {
  isAbsolute,
  // Node's throws only for a URL that names no path here, such as one of another scheme, with a
  // host, or with an encoded slash, so every error is that answer.
  fileURLToPath(url) {
    const path = trySync$(() => fileURLToPath(url));
    return path.error === null ? path.data : undefined;
  },
  join: (directory, rel) => join(directory, ...rel.split('/')),
  parent: dirname,
  real: path => missingAsUndefined(() => realpathSync.native(path)),
  within(path, directory) {
    const rel = relative(directory, path);
    return (
      rel === '' ||
      (rel !== '..' && rel.startsWith(`..${sep}`) === false && isAbsolute(rel) === false)
    );
  },
  relative: (directory, path) => relative(directory, path).split(sep).join('/'),
  entry: path => {
    const stats = missingAsUndefined(() => lstatSync(path));
    return stats === undefined ? undefined : entryOf(stats);
  },
  readLink: path => readlinkSync(path),
  read,
  names: directory => readdirSync(directory).sort(),
  mode: path => statSync(path).mode & 0o777,
  size: path => statSync(path).size,
  makeDirectory: (path, mode) => mkdirSync(path, { mode }),
  removeDirectory: rmdirSync,
  stage: (path, bytes, mode) => namedAt(path, () => stage(path, bytes, mode)),
  move: (from, to) => namedAt(to, () => renameSync(from, to)),
  remove: path => rmSync(path, { force: true }),
  encode: text => new TextEncoder().encode(text),
  decode,
};

function entryOf(stats: Stats) {
  if (stats.isSymbolicLink()) return 'link';
  if (stats.isFile()) return 'file';
  return stats.isDirectory() ? 'directory' : 'other';
}

// The file is read to one byte past the limit, so a larger one is told without reading it all.
// The caller checked the path before this open, and another program can swap a directory of it for
// a link between the two; the lock of a root closes that once it is built (TODO #3).
function read(path: string, limit: number) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  const { data, error } = trySync$(() => readUpTo(fd, limit));
  closeSync(fd);
  if (error !== null) throw error;
  return data;
}

// To the end of the file, which may have grown since its size was read: never cut.
function readUpTo(fd: number, limit: number) {
  if (fstatSync(fd).size > limit) return undefined;
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (length <= limit) {
    const chunk = new Uint8Array(Math.min(CHUNK_BYTES, limit + 1 - length));
    const got = readSync(fd, chunk, 0, chunk.length, null);
    if (got === 0) return joined(chunks, length);
    chunks.push(chunk.subarray(0, got));
    length += got;
  }
  return undefined;
}

function joined(chunks: readonly Uint8Array[], length: number) {
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  return bytes;
}

// A text whose bytes are no UTF-8 has none; a byte order mark stays, so the text writes back whole.
function decode(bytes: Uint8Array) {
  const text = trySync$(() =>
    new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes),
  );
  return text.error === null ? text.data : undefined;
}

// The caller knows the target, never the temporary file, so a system error of either names the
// target: open, write, chmod, sync and rename of the temporary file, and an error on its file
// descriptor that names no path at all. Its syscall and code stay; the error is the cause.
function namedAt<Returned>(path: string, work: () => Returned) {
  const { data, error } = trySync$(work);
  if (error === null) return data;
  if (isText(error, 'syscall') && isText(error, 'code')) {
    const { syscall, code } = error;
    throw Object.assign(new Error(`${code}: ${syscall} of ${path}`, { cause: error }), {
      syscall,
      code,
      path,
    });
  }
  throw error;
}

const isText = <Key extends string>(error: object, key: Key): error is Record<Key, string> =>
  typeof Object.getOwnPropertyDescriptor(error, key)?.value === 'string';

// A temporary name no other call picks, hidden beside the target; removed when the write fails.
// It does not hold the name of the target, so it fits wherever the target's name fits.
function stage(path: string, bytes: Uint8Array, mode: number) {
  const temp = join(dirname(path), `.${randomUUID()}.adx-tmp`);
  const fd = openSync(temp, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL, mode);
  const { error } = trySync$(() => written(fd, bytes, mode));
  closeSync(fd);
  if (error === null) return temp;
  rmSync(temp, { force: true });
  throw error;
}

// The mode is set again, since the umask of the process takes bits from the one open gives.
function written(fd: number, bytes: Uint8Array, mode: number) {
  for (let done = 0; done < bytes.length;) done += writeSync(fd, bytes, done);
  fchmod(fd, mode);
  fsyncSync(fd);
}

function fchmod(fd: number, mode: number) {
  if (process.platform !== 'win32') fchmodSync(fd, mode);
}

function missingAsUndefined<Returned>(work: () => Returned) {
  const { data, error } = trySync$(work);
  if (error === null) return data;
  if ('code' in error && typeof error.code === 'string' && MISSING_ERRORS.has(error.code))
    return undefined;
  throw error;
}
