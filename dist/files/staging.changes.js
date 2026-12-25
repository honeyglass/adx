import { trySync$ } from '@honeyglass/utils/ts';
import { CHANGES_LIMIT } from "./limits.js";
export function changesOf(before, after, file) {
    const lists = { added: [], changed: [], removed: [] };
    if (before === undefined || after === undefined)
        return cut({ ...lists, changed: [file] });
    const oldJson = trySync$(() => JSON.parse(before));
    const newJson = trySync$(() => JSON.parse(after));
    if (oldJson.error === null && newJson.error === null) {
        jsonChanges(oldJson.data, newJson.data, [], lists);
    }
    else {
        lineChanges(before.split('\n'), after.split('\n'), lists);
    }
    return cut(lists);
}
function jsonChanges(old, next, path, lists) {
    if (isContainer(old) && isContainer(next) && Array.isArray(old) === Array.isArray(next)) {
        const keys = [...new Set([...Object.keys(old), ...Object.keys(next)])];
        for (const key of keys) {
            const at = [...path, key];
            if (Object.hasOwn(old, key) === false)
                lists.added.push(at.join('.'));
            else if (Object.hasOwn(next, key) === false)
                lists.removed.push(at.join('.'));
            else
                jsonChanges(Reflect.get(old, key), Reflect.get(next, key), at, lists);
        }
        return;
    }
    if (isContainer(old) || isContainer(next) || old !== next)
        lists.changed.push(path.join('.'));
}
function lineChanges(old, next, lists) {
    lists.added.push(...beyond(next, old));
    lists.removed.push(...beyond(old, next));
}
function beyond(lines, other) {
    const left = new Map();
    for (const line of other)
        left.set(line, (left.get(line) ?? 0) + 1);
    return lines.filter(line => {
        const count = left.get(line) ?? 0;
        left.set(line, count - 1);
        return count <= 0;
    });
}
function cut({ added, changed, removed }) {
    const more = [added, changed, removed].reduce((sum, list) => sum + Math.max(0, list.length - CHANGES_LIMIT), 0);
    const first = (list) => list.slice(0, CHANGES_LIMIT);
    return { added: first(added), changed: first(changed), removed: first(removed), more };
}
const isContainer = (value) => typeof value === 'object' && value !== null;
