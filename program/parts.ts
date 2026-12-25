import { runDirAt, runPlaceOf } from '#core';
import type { Inside, RunDir, RunPart } from '#core';

export function runDir(): RunDir;
export function runDir<const Relative extends string>(path: Relative & Inside<Relative>): RunDir;
export function runDir(path?: string): RunDir {
  return runDirAt(path);
}

export function partsOf(arg: unknown): RunPart[] | 'empty' | undefined {
  if (typeof arg !== 'string' && Array.isArray(arg) === false) return undefined;
  const given: readonly unknown[] = typeof arg === 'string' ? [arg] : arg;
  const parts: RunPart[] = [];
  for (const part of given.map(partOf)) {
    if (part === undefined || part === 'empty') return part;
    parts.push(part);
  }
  return parts;
}

function partOf(part: unknown): RunPart | 'empty' | undefined {
  if (typeof part === 'string') return part.includes('\0') ? undefined : part;
  const at = runPlaceOf(part);
  if (at === 'none') return undefined;
  if (at.path === '') return 'empty';
  return { inside: at.path ?? '' };
}

export const textsOf = (parts: readonly RunPart[]) =>
  parts.filter(part => typeof part === 'string').filter(text => text !== '');

export const shownArgs = (args: readonly (readonly RunPart[])[]) =>
  args.map(parts =>
    parts.map(part => (typeof part === 'string' ? part : part.inside || '.')).join(''),
  );
