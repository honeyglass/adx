import { z } from 'zod';
import { ID, MULTILINE, shownAs } from '#core';
import { handle, tree } from "./handle.js";
import { absoluteIn, rootIn } from "./paths.js";
import { RemoteHandle } from "./remotefile.js";
import { wordOf } from "./words.js";
import { SCHEME } from "./limits.js";
const unnamed = new WeakSet();
const fields = new WeakMap();
export function dir(roots, options) {
    const label = wordOf(options?.label);
    const all = listOf(roots);
    return path(label, rel => placed(all, rel, (root, given, named) => tree(root, given, { label, ...named })), {
        roots: all,
        writes: false,
    });
}
export function inFile(roots, options) {
    const label = wordOf(options?.label);
    const remote = options?.remote;
    const all = listOf(roots);
    const file = (rel) => placed(all, rel, (root, given, named) => handle(root, given, 'in', { label, ...named }));
    if (remote === undefined)
        return path(label, file, { roots: all, writes: false });
    return path(label, rel => (SCHEME.test(rel) ? new RemoteHandle(remote, rel, label) : file(rel)), {
        roots: all,
        writes: false,
        remote,
    });
}
export function outFile(root, options) {
    const label = wordOf(options?.label);
    return path(label, rel => handle(root, rel, 'out', { label }), { roots: [root], writes: true });
}
const listOf = (roots) => (isList(roots) ? roots : [roots]);
const isList = (roots) => Array.isArray(roots);
function placed(roots, rel, made) {
    const [first] = roots;
    if (roots.length === 1)
        return made(first, rel, {});
    const at = rootIn(roots, rel);
    if (at === undefined)
        return made(first, rel, {});
    if (at === 'unplaced')
        return made(first, `/${rel}`, { typed: rel });
    const value = made(at.root, at.path, at.path === rel ? {} : { typed: rel });
    const absolute = absoluteIn(at.root, value.path);
    if (absolute !== undefined)
        shownAs(value, absolute);
    return value;
}
export const isUnnamed = (schema) => unnamed.has(schema);
export const writtenRoot = (schema) => {
    const field = fields.get(schema);
    return field?.writes === true ? field.roots[0] : undefined;
};
export const rootsOf = (schema) => fields.get(schema)?.roots ?? [];
export const remoteOf = (schema) => fields.get(schema)?.remote;
function path(label, made, field) {
    const transform = z.transform(made);
    if (label === undefined)
        unnamed.add(transform);
    fields.set(transform, field);
    return z.string().pipe(transform);
}
export function id() {
    return z.string().check(ID);
}
export function multiline() {
    return z.string().check(MULTILINE);
}
