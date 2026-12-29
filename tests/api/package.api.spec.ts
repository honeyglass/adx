import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

const Package = z.object({ dependencies: z.record(z.string(), z.string()) });
const Listed = z.tuple([
  z.object({ dependencies: z.record(z.string(), z.object({ version: z.string() })) }),
]);

test('package.json names each dependency at the exact version of the lockfile', async () => {
  const { dependencies } = Package.parse(
    JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8')),
  );
  const args = ['ls', '--prod', '--depth', '0', '--json', '--lockfile-only'];
  const list = spawnSync('pnpm', args, { cwd: ROOT, encoding: 'utf8' });
  assert.equal(list.status, 0, `pnpm ls failed:\n${list.stderr}`);
  const [listed] = Listed.parse(JSON.parse(list.stdout));
  const locked = Object.entries(listed.dependencies).map(([name, { version }]) => [name, version]);
  assert.deepEqual(dependencies, Object.fromEntries(locked));
});
