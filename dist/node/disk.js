import { randomUUID } from 'node:crypto';
import process from 'node:process';
import { closeSync, constants, fchmodSync, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readdirSync, readlinkSync, readSync, realpathSync, renameSync, rmdirSync, rmSync, statSync, writeSync, } from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { trySync$ } from '@honeyglass/utils/ts';
import { CHUNK_BYTES, MISSING_ERRORS } from "./limits.js";
export const disk = {
    isAbsolute,
    fileURLToPath(url) {
        const path = trySync$(() => fileURLToPath(url));
        return path.error === null ? path.data : undefined;
    },
    join: (directory, rel) => join(directory, ...rel.split('/')),
    parent: dirname,
    real: path => missingAsUndefined(() => realpathSync.native(path)),
    within(path, directory) {
        const rel = relative(directory, path);
        return (rel === '' ||
            (rel !== '..' && rel.startsWith(`..${sep}`) === false && isAbsolute(rel) === false));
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
function entryOf(stats) {
    if (stats.isSymbolicLink())
        return 'link';
    if (stats.isFile())
        return 'file';
    return stats.isDirectory() ? 'directory' : 'other';
}
function read(path, limit) {
    const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const { data, error } = trySync$(() => readUpTo(fd, limit));
    closeSync(fd);
    if (error !== null)
        throw error;
    return data;
}
function readUpTo(fd, limit) {
    if (fstatSync(fd).size > limit)
        return undefined;
    const chunks = [];
    let length = 0;
    while (length <= limit) {
        const chunk = new Uint8Array(Math.min(CHUNK_BYTES, limit + 1 - length));
        const got = readSync(fd, chunk, 0, chunk.length, null);
        if (got === 0)
            return joined(chunks, length);
        chunks.push(chunk.subarray(0, got));
        length += got;
    }
    return undefined;
}
function joined(chunks, length) {
    const bytes = new Uint8Array(length);
    let at = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, at);
        at += chunk.length;
    }
    return bytes;
}
function decode(bytes) {
    const text = trySync$(() => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes));
    return text.error === null ? text.data : undefined;
}
function namedAt(path, work) {
    const { data, error } = trySync$(work);
    if (error === null)
        return data;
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
const isText = (error, key) => typeof Object.getOwnPropertyDescriptor(error, key)?.value === 'string';
function stage(path, bytes, mode) {
    // Beside the target, not in the temp directory: a rename works only inside one file system.
    const temp = join(dirname(path), `.${randomUUID()}.adx-tmp`);
    const fd = openSync(temp, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL, mode);
    const { error } = trySync$(() => written(fd, bytes, mode));
    closeSync(fd);
    if (error === null)
        return temp;
    rmSync(temp, { force: true });
    throw error;
}
function written(fd, bytes, mode) {
    for (let done = 0; done < bytes.length;)
        done += writeSync(fd, bytes, done);
    // Set again, since the umask of the process takes bits from the mode given to open.
    fchmod(fd, mode);
    fsyncSync(fd);
}
function fchmod(fd, mode) {
    if (process.platform !== 'win32')
        fchmodSync(fd, mode);
}
function missingAsUndefined(work) {
    const { data, error } = trySync$(work);
    if (error === null)
        return data;
    if ('code' in error && typeof error.code === 'string' && MISSING_ERRORS.has(error.code))
        return undefined;
    throw error;
}
