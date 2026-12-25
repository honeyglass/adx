import { trySync$ } from '@honeyglass/utils/ts';
import type { Changes } from '#core';
import { CHANGES_LIMIT } from './limits.ts';

type Lists = { added: string[]; changed: string[]; removed: string[] };

export function changesOf(
  before: string | undefined,
  after: string | undefined,
  file: string,
): Changes {
  const lists: Lists = { added: [], changed: [], removed: [] };
  if (before === undefined || after === undefined) return cut({ ...lists, changed: [file] });
  const oldJson = trySync$((): unknown => JSON.parse(before));
  const newJson = trySync$((): unknown => JSON.parse(after));
  if (oldJson.error === null && newJson.error === null) {
    jsonChanges(oldJson.data, newJson.data, [], lists);
  } else {
    lineChanges(before.split('\n'), after.split('\n'), lists);
  }
  return cut(lists);
}

function jsonChanges(old: unknown, next: unknown, path: string[], lists: Lists) {
  if (isContainer(old) && isContainer(next) && Array.isArray(old) === Array.isArray(next)) {
    const keys = [...new Set([...Object.keys(old), ...Object.keys(next)])];
    for (const key of keys) {
      const at = [...path, key];
      if (Object.hasOwn(old, key) === false) lists.added.push(at.join('.'));
      else if (Object.hasOwn(next, key) === false) lists.removed.push(at.join('.'));
      else jsonChanges(Reflect.get(old, key), Reflect.get(next, key), at, lists);
    }
    return;
  }
  if (isContainer(old) || isContainer(next) || old !== next) lists.changed.push(path.join('.'));
}

function lineChanges(old: readonly string[], next: readonly string[], lists: Lists) {
  lists.added.push(...beyond(next, old));
  lists.removed.push(...beyond(old, next));
}

function beyond(lines: readonly string[], other: readonly string[]) {
  const left = new Map<string, number>();
  for (const line of other) left.set(line, (left.get(line) ?? 0) + 1);
  return lines.filter(line => {
    const count = left.get(line) ?? 0;
    left.set(line, count - 1);
    return count <= 0;
  });
}

function cut({ added, changed, removed }: Lists): Changes {
  const more = [added, changed, removed].reduce(
    (sum, list) => sum + Math.max(0, list.length - CHANGES_LIMIT),
    0,
  );
  const first = (list: string[]) => list.slice(0, CHANGES_LIMIT);
  return { added: first(added), changed: first(changed), removed: first(removed), more };
}

const isContainer = (value: unknown): value is object =>
  typeof value === 'object' && value !== null;
