import { shown, trySync$ } from '@honeyglass/utils/ts';
import { systemRefused } from '#core';
import type { Issue, PathError, Root } from '#core';
import { located } from './located.ts';
import { CHOSEN_ERRORS } from './limits.ts';
import { pathRefused } from './issues.ts';

// A handler gets no path of a root, so the message never names its directory.
export function systemIssue(
  error: PathError,
  root: Root,
  chosen: boolean,
  written: string | undefined,
): Issue {
  const where = whereIn(root, error.path);
  const failed = (what: string) => `${error.syscall} of ${what} failed with ${error.code}`;
  if (where.at === 'root') {
    return systemRefused.issue(failed(`the directory of the root ${root.name}`)).at(root);
  }
  if (where.at === 'above') {
    return systemRefused.issue(failed(`a directory above the root ${root.name}`)).at(root);
  }
  const code = chosen && CHOSEN_ERRORS.has(error.code) ? pathRefused : systemRefused;
  return code.issue(failed(shown(where.at === 'below' ? where.rel : (written ?? error.path))));
}

type Where = { at: 'below'; rel: string } | { at: 'root' | 'above' | 'outside' };

function whereIn(root: Root, path: string): Where {
  const { disk } = located();
  const found = trySync$(() => located().directoryOf(root).directory);
  if (found.error !== null) return { at: 'outside' };
  const real = trySync$(() => disk.real(found.data));
  const directories = [real.error === null ? real.data : undefined, found.data].filter(
    (directory): directory is string => directory !== undefined,
  );
  for (const directory of directories) {
    if (disk.within(path, directory) === false) continue;
    const rel = disk.relative(directory, path);
    return rel === '' ? { at: 'root' } : { at: 'below', rel };
  }
  return directories.some(directory => disk.within(directory, path))
    ? { at: 'above' }
    : { at: 'outside' };
}
