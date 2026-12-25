import { shown } from '@honeyglass/utils/ts';
import { actionOfIssue, asBug, declaration, factsOf, linkedDir, refusedWith, systemRefused, UNKNOWN_STATE, withoutUser, } from '#core';
import { directoryAt, handle, listed } from "./handle.js";
import { wordOf } from "./words.js";
import { SHIPPED_HINT, WRITABLE } from "./limits.js";
const places = new WeakMap();
export function envDir(variable, location) {
    return made({ kind: 'env', variable, location });
}
export function marker(file) {
    return made({ kind: 'marker', file });
}
export const cwd = made({ kind: 'cwd' });
function made(place) {
    const source = {};
    places.set(source, place);
    return source;
}
const roots = new WeakMap();
const texts = new WeakMap();
const reads = new WeakMap();
export function root(name, from, options) {
    const made = new Directory(name);
    // A copy, so no later change of the author's object, nor a subclass, moves the root.
    const kept = from instanceof URL ? new URL(from.href) : from;
    const place = typeof kept === 'string' || kept instanceof URL
        ? { kind: 'fixed', path: kept }
        : places.get(kept);
    if (place !== undefined)
        roots.set(made, place);
    texts.set(made, options?.description);
    reads.set(made, options?.readOnly);
    return made;
}
export const isReadOnly = (root) => WRITABLE.includes(reads.get(root)) === false;
export function readOnlyIssue(root) {
    const value = reads.get(root);
    if (value === undefined || typeof value === 'boolean')
        return undefined;
    return declaration.issue(`the root ${root.name} has a readOnly that is no boolean`);
}
export function fixedIssue(root, disk) {
    const place = placeOf(root);
    if (place?.kind !== 'fixed')
        return undefined;
    const path = fixedPathOf(root, place.path, disk);
    if (typeof path !== 'string')
        return path;
    if (reads.get(root) === true)
        return undefined;
    return declaration.issue(`the root ${root.name} lies at a fixed path, which only a root with readOnly: true takes`);
}
export function fixedPathOf(root, from, disk) {
    if (from instanceof URL) {
        const path = disk.fileURLToPath(from);
        if (path !== undefined)
            return fixedPathOf(root, path, disk);
        const message = `the root ${root.name} lies at ${shown(withoutUser(from))}, a URL that names no path`;
        return declaration.issue(message);
    }
    if (from.startsWith('/') && from.includes('\0') === false)
        return from;
    return declaration.issue(`the root ${root.name} lies at ${shown(from)}, no absolute path`);
}
// A definition, from POSIX: NUL ends every path.
export function markerIssue(root) {
    const place = placeOf(root);
    if (place?.kind !== 'marker' || place.file.includes('\0') === false)
        return undefined;
    return declaration.issue(`the root ${root.name} looks for ${shown(place.file)}, no file name`);
}
// A definition, from POSIX: NUL ends every path.
export function locationIssue(root) {
    const place = placeOf(root);
    if (place?.kind !== 'env' || place.location?.includes('\0') !== true)
        return undefined;
    return declaration.issue(`the root ${root.name} lies at ${shown(place.location)}, no path`);
}
export const descriptionOf = (root) => wordOf(texts.get(root));
export function shownLocation(root, tool) {
    const place = placeOf(root);
    if (place?.kind === 'env')
        return place.location ?? `~/.${tool}`;
    if (place?.kind === 'marker') {
        return `the nearest directory from the working directory up that holds ${place.file}`;
    }
    return place?.kind === 'cwd' ? 'the working directory' : undefined;
}
export const rootOptions = (roots) => roots.map((root) => {
    const place = placeOf(root);
    return place?.kind === 'env'
        ? { name: root.name, variable: place.variable }
        : { name: root.name };
});
export const placeOf = (value) => roots.get(value);
const SYSTEM_REFUSED = factsOf(systemRefused).code;
export function shippedIssue(root, issue) {
    const kept = placeOf(root)?.kind !== 'fixed' || issue.code === SYSTEM_REFUSED;
    if (kept || actionOfIssue(issue) === 'bug')
        return issue;
    return asBug(issue, SHIPPED_HINT);
}
export const followsCwd = (root) => {
    const kind = placeOf(root)?.kind;
    return kind === 'marker' || kind === 'cwd';
};
function named(of, root, options) {
    const given = options?.at;
    const at = given === undefined ? root : given;
    const label = wordOf(options?.label);
    const field = wordOf(at);
    const place = field === undefined ? (at instanceof Directory ? at : undefined) : [field];
    if (place !== undefined && label !== undefined)
        return { at: place, label };
    const wrong = [
        place === undefined ? 'an at that names no field or root' : [],
        label === undefined ? 'no label' : [],
    ]
        .flat()
        .join(', and ');
    const issue = declaration.issue(`${of} of the root ${root.name} has ${wrong}`);
    throw refusedWith([issue], UNKNOWN_STATE);
}
class Directory {
    name;
    constructor(name) {
        this.name = name;
    }
    file(path, options) {
        return handle(this, path, 'plain', named(`the file ${shown(path)}`, this, options));
    }
    async list(dir, suffix, options) {
        return listed(this, dir, suffix, named(`the list ${shown(dir)}`, this, options));
    }
    dir(path) {
        return linkedDir({
            readOnly: () => isReadOnly(this),
            ofProgram: false,
            directory: () => directoryAt(this, path),
        });
    }
}
