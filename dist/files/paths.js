import { shown, trySync$ } from '@honeyglass/utils/ts';
import { fileNotFound, invalidInput, Issue, NOTHING_CHANGED, Refused, refusedOf, refusedWith, systemRefused, } from '#core';
import { ENTRY_WORDS, NAME_BYTES, SYMLOOP_MAX } from "./limits.js";
import { located, running } from "./located.js";
import { notADirectory, notAFile, pathOutside } from "./issues.js";
export function found(root, rel, name, chosen) {
    return readOrThrown(() => {
        const parts = partsIn(root, rel, chosen, false);
        if (parts === LOOPED)
            return looped(name);
        if (parts === undefined)
            return outside(root, name);
        const long = tooLong(name, parts);
        if (long !== undefined)
            return long;
        const at = { rel: parts.join('/') || '.' };
        const { disk } = located();
        const directory = located().directoryOf(root).directory;
        const realRoot = disk.real(directory);
        const last = parts.at(-1);
        if (realRoot === undefined)
            return { ...at, path: undefined };
        if (last === undefined)
            return { ...at, path: realRoot, entry: disk.entry(realRoot) ?? 'other' };
        const way = wayOf(root, name, realRoot, parts);
        if (way instanceof Issue)
            return way;
        if (way.depth < parts.length - 1)
            return { ...at, path: undefined };
        const path = disk.join(way.base, last);
        const entry = disk.entry(path);
        return entry === undefined ? { ...at, path: undefined } : { ...at, path, entry };
    });
}
export function target(root, rel, name, chosen) {
    return readOrThrown(() => {
        const parts = partsIn(root, rel, chosen, true);
        if (parts === LOOPED)
            return looped(name);
        if (parts === undefined)
            return outside(root, name);
        if (parts.length === 0)
            return notAFile.issue(`${name} is the directory of the root`);
        const long = tooLong(name, parts);
        if (long !== undefined)
            return long;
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
        if (way instanceof Issue)
            return way;
        const directories = below(way.base, parts.slice(way.depth, -1));
        const path = disk.join(way.base, parts.slice(way.depth).join('/'));
        const entry = directories.length === 0 ? disk.entry(path) : undefined;
        if (entry === 'directory' || entry === 'other')
            return noFile(name, entry);
        return { rel: parts.join('/'), path, entry, directories };
    });
}
export function kindIssue(root, rel, kind, name) {
    if (kind === 'out') {
        const to = target(root, rel, name, true);
        return to instanceof Issue ? to : undefined;
    }
    const at = found(root, rel, name, true);
    if (at instanceof Issue)
        return at;
    if (at.path === undefined)
        return notFound(root, name);
    if (kind === 'dir' && at.entry !== 'directory')
        return noDirectory(name, at.entry);
    if (kind === 'in' && at.entry !== 'file')
        return noFile(name, at.entry);
    return undefined;
}
export const notFound = (root, name) => fileNotFound.issue(`${name} is not in the root ${root.name}`);
export const noFile = (name, entry) => notAFile.issue(`${name} is ${ENTRY_WORDS[entry]}, not a regular file`);
export const noDirectory = (name, entry) => notADirectory.issue(`${name} is ${ENTRY_WORDS[entry]}, not a directory`);
export function openedOrThrown(at) {
    if (at instanceof Issue)
        throw refusedWith([at], NOTHING_CHANGED);
    return at;
}
export function readOrThrown(work) {
    const { data, error } = trySync$(work);
    if (error === null)
        return data;
    if (error instanceof Refused)
        throw error;
    throw refusedOf(error, NOTHING_CHANGED);
}
// NUL: a definition, from POSIX, where it ends every path, so the disk would open another one.
function partsOf(rel) {
    if (rel.startsWith('/') || rel.includes('\0'))
        return undefined;
    const parts = [];
    for (const part of rel.split('/')) {
        if (part === '' || part === '.')
            continue;
        if (part !== '..')
            parts.push(part);
        else if (parts.pop() === undefined)
            return undefined;
    }
    return parts;
}
export function chosenRel(root, rel, write) {
    const call = running();
    if (call === undefined || call.disk.isAbsolute(rel) === false)
        return rel;
    const parts = trySync$(() => partsIn(root, rel, true, write));
    if (parts.error !== null || parts.data === undefined || parts.data === LOOPED)
        return rel;
    return parts.data.join('/') || '.';
}
export function rootIn(roots, rel) {
    const call = running();
    const [first, ...later] = roots;
    if (call === undefined)
        return { root: first, path: rel };
    if (call.disk.isAbsolute(rel))
        return foundIn(roots, rel);
    if (isIn(first, rel))
        return { root: first, path: rel };
    const directory = trySync$(() => realOf(call.directoryOf(first).directory));
    if (directory.error !== null)
        return 'unplaced';
    return foundIn(later, `${directory.data}/${rel}`);
}
const foundIn = (roots, path) => {
    const root = roots.find(each => isIn(each, path));
    return root === undefined ? undefined : { root, path };
};
function isIn(root, rel) {
    const parts = trySync$(() => partsIn(root, rel, true, false));
    return parts.error === null && Array.isArray(parts.data);
}
export function absoluteIn(root, rel) {
    const call = running();
    if (call === undefined)
        return undefined;
    const directory = trySync$(() => call.directoryOf(root).directory);
    return directory.error === null ? call.disk.join(directory.data, rel) : undefined;
}
export function writeIssue(root, rel, name) {
    return readOrThrown(() => {
        if (located().disk.isAbsolute(rel) === false)
            return undefined;
        const parts = partsIn(root, rel, true, true);
        if (parts === LOOPED)
            return looped(name);
        return parts === undefined ? outside(root, name) : undefined;
    });
}
function partsIn(root, rel, chosen, write) {
    const { disk } = located();
    if (chosen === false || disk.isAbsolute(rel) === false || rel.includes('\0')) {
        return partsOf(rel);
    }
    const directory = located().directoryOf(root).directory;
    const base = disk.real(directory);
    if (base === undefined) {
        const place = realOf(rel);
        const start = realOf(directory);
        return disk.within(place, start) ? partsOf(disk.relative(start, place)) : undefined;
    }
    return wayIn(rel, base, write);
}
const LOOPED = Symbol('looped');
const looped = (name) => systemRefused.issue(`${name} leads through more than ${SYMLOOP_MAX} links`);
function wayIn(rel, base, write) {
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
        if (name === undefined)
            return undefined;
        if (name === '' || name === '.')
            continue;
        if (name === '..') {
            at = disk.parent(at);
            continue;
        }
        const next = disk.join(at, name);
        const entry = disk.entry(next);
        if (entry === undefined)
            return undefined;
        if (entry !== 'link') {
            at = disk.real(next) ?? next;
            continue;
        }
        if (write && rest.every(part => part === '' || part === '.'))
            return undefined;
        links += 1;
        if (links > SYMLOOP_MAX)
            return LOOPED;
        const held = disk.readLink(next);
        if (disk.isAbsolute(held))
            at = '/';
        rest.push(...held.split('/').reverse());
    }
}
function realOf(path) {
    const { disk } = located();
    const real = disk.real(path);
    if (real !== undefined)
        return real;
    const parent = disk.parent(path);
    return parent === path ? path : disk.join(realOf(parent), disk.relative(parent, path));
}
export function cleaned(rel) {
    const parts = partsOf(rel);
    return parts === undefined ? rel : parts.join('/') || '.';
}
// Checked before the disk is asked: where the directory is still to be made, the system refuses
// such a name only in the real run, after the dry run passed.
function tooLong(name, parts) {
    const { disk } = located();
    const long = parts.find(part => disk.encode(part).length > NAME_BYTES);
    if (long === undefined)
        return undefined;
    return invalidInput.issue(`${name} holds a name of more than ${NAME_BYTES} bytes`);
}
const outside = (root, name) => pathOutside.issue(`${name} leads out of the root ${root.name}`);
function wayOf(root, name, realRoot, parts) {
    const { disk } = located();
    const top = disk.entry(realRoot) ?? 'other';
    if (top !== 'directory') {
        const issue = notADirectory.issue(`the directory of the root ${root.name} is ${ENTRY_WORDS[top]}, not a directory`);
        return issue.at(root);
    }
    let base = realRoot;
    for (const [depth, part] of parts.slice(0, -1).entries()) {
        const next = disk.join(base, part);
        const entry = disk.entry(next);
        if (entry === undefined)
            return { base, depth };
        if (entry !== 'directory')
            return through(name, parts.slice(0, depth + 1), entry);
        base = next;
    }
    return { base, depth: parts.length - 1 };
}
const through = (name, way, entry) => notADirectory.issue(`${name} goes through ${shown(way.join('/'))}, which is ${ENTRY_WORDS[entry]}, not a directory`);
function below(directory, parts) {
    const { disk } = located();
    return parts.map((_, i) => disk.join(directory, parts.slice(0, i + 1).join('/')));
}
function missingAbove(directory) {
    const { disk } = located();
    const parent = disk.parent(directory);
    if (parent === directory || disk.real(parent) !== undefined)
        return [directory];
    return [...missingAbove(parent), directory];
}
