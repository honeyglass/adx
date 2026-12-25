import { runDirAt, runPlaceOf } from '#core';
export function runDir(path) {
    return runDirAt(path);
}
export function partsOf(arg) {
    if (typeof arg !== 'string' && Array.isArray(arg) === false)
        return undefined;
    const given = typeof arg === 'string' ? [arg] : arg;
    const parts = [];
    for (const part of given.map(partOf)) {
        if (part === undefined || part === 'empty')
            return part;
        parts.push(part);
    }
    return parts;
}
function partOf(part) {
    if (typeof part === 'string')
        return part.includes('\0') ? undefined : part;
    const at = runPlaceOf(part);
    if (at === 'none')
        return undefined;
    if (at.path === '')
        return 'empty';
    return { inside: at.path ?? '' };
}
export const textsOf = (parts) => parts.filter(part => typeof part === 'string').filter(text => text !== '');
export const shownArgs = (args) => args.map(parts => parts.map(part => (typeof part === 'string' ? part : part.inside || '.')).join(''));
