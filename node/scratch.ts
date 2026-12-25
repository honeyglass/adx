import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { disk } from './disk.ts';
import { hold } from './run.held.ts';
import { network } from './network.ts';
import { programs } from './run.ts';
import { scope } from './around.scope.ts';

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

export function seeded(seed: string, directory: string) {
  cpSync(resolve(seed), directory, { recursive: true });
}
