/**
 * The scratch directories of one call of the test kit, so a test never touches the person's data.
 *
 * scratch: a fresh home directory, a temp directory and, unless the test names one, a fresh working
 * directory; its remove() takes them away again, as a signal to adxcheck does.
 * seeded: a seed directory copied into a data directory.
 *
 * A relative path of a test, a seed or a working directory, is read from the directory the test
 * runs in.
 *
 * @example const made = scratch(undefined); seeded('tests/seed', join(made.home, '.hello'));
 */
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { disk } from './disk.ts';
import { hold } from './run.held.ts';
import { network } from './network.ts';
import { programs } from './run.ts';
import { scope } from './around.scope.ts';

/** @param cwd - the working directory the test names, kept after the call */
export function scratch(cwd: string | undefined) {
  const made = mkdtempSync(join(tmpdir(), 'adx-run-'));
  const home = join(made, 'home');
  mkdirSync(home);
  const tmp = join(made, 'tmp');
  mkdirSync(tmp);
  const work = cwd === undefined ? join(made, 'work') : resolve(cwd);
  if (cwd === undefined) mkdirSync(work);
  const remove = hold(() => rmSync(made, { recursive: true, force: true }));
  return { directory: made, home, tmp, cwd: work, disk, scope, network, programs, remove };
}

/**
 * @param seed - the directory of files the tool should find
 * @param directory - the data directory of a root, which the copy makes
 */
export function seeded(seed: string, directory: string) {
  cpSync(resolve(seed), directory, { recursive: true });
}
