import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import * as door from '@honeyglass/adx/zod';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

const UTILS = '@honeyglass/utils';
const ZOD = 'zod';
const PINNED = /^github:honeyglass\/utils#([0-9a-f]{40})$/;

const Named = z.record(z.string(), z.string());
const Package = z.object({ dependencies: Named, peerDependencies: Named, devDependencies: Named });
const Locked = z.record(z.string(), z.object({ version: z.string(), resolved: z.string() }));
const Listed = z.tuple([z.object({ dependencies: Locked, devDependencies: Locked })]);

const read = async () =>
  Package.parse(JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8')));

function locked() {
  const args = ['ls', '--depth', '0', '--json', '--lockfile-only'];
  const list = spawnSync('pnpm', args, { cwd: ROOT, encoding: 'utf8' });
  assert.equal(list.status, 0, `pnpm ls failed:\n${list.stderr}`);
  return Listed.parse(JSON.parse(list.stdout))[0];
}

const archive = (commit: string) => `https://codeload.github.com/honeyglass/utils/tar.gz/${commit}`;

type Utils = { peer: string | undefined; dev: string | undefined; resolved: string | undefined };

function atOneCommit({ peer, dev, resolved }: Utils) {
  const commit = PINNED.exec(peer ?? '')?.[1];
  return commit !== undefined && dev === peer && resolved === archive(commit);
}

type Names = z.output<typeof Package>;

const amongDependenciesAlone = (names: Names, name: string) =>
  name in names.dependencies &&
  name in names.peerDependencies === false &&
  name in names.devDependencies === false;

test('package.json names each dependency at the exact version of the lockfile', async () => {
  const { dependencies } = await read();
  const versions = Object.entries(locked().dependencies).map(([name, { version }]) => [
    name,
    version,
  ]);
  assert.deepEqual(dependencies, Object.fromEntries(versions));
});

test('package.json names utils as a peer and a dev dependency at one whole commit, the one of the lockfile', async () => {
  const { peerDependencies, devDependencies } = await read();
  const utils = {
    peer: peerDependencies[UTILS],
    dev: devDependencies[UTILS],
    resolved: locked().devDependencies[UTILS]?.resolved,
  };
  assert.ok(atOneCommit(utils), JSON.stringify(utils));
});

test('refuses utils at a branch, a tag or a short commit, and at two commits', () => {
  const commit = 'a6c8b941393ba0831b2909a54dae0a59d40f50bf';
  const other = '52821c0100000000000000000000000000000000';
  const at = (ref: string) => `github:honeyglass/utils#${ref}`;
  const whole = { peer: at(commit), dev: at(commit), resolved: archive(commit) };
  assert.equal(atOneCommit(whole), true);
  for (const ref of ['main', 'v1.0.0', commit.slice(0, 7)]) {
    assert.equal(atOneCommit({ ...whole, peer: at(ref), dev: at(ref) }), false, ref);
  }
  assert.equal(atOneCommit({ ...whole, peer: at(other) }), false);
  assert.equal(atOneCommit({ ...whole, dev: at(other) }), false);
  assert.equal(atOneCommit({ ...whole, resolved: archive(other) }), false);
  assert.equal(atOneCommit({ ...whole, peer: undefined }), false);
});

test('package.json names zod among the dependencies alone', async () => {
  assert.equal(amongDependenciesAlone(await read(), ZOD), true);
});

test('refuses zod as a peer, as a dev dependency and as no dependency', () => {
  const zod = { [ZOD]: '4.6.7' };
  const alone = { dependencies: zod, peerDependencies: {}, devDependencies: {} };
  assert.equal(amongDependenciesAlone(alone, ZOD), true);
  assert.equal(amongDependenciesAlone({ ...alone, peerDependencies: zod }, ZOD), false);
  assert.equal(amongDependenciesAlone({ ...alone, devDependencies: zod }, ZOD), false);
  assert.equal(amongDependenciesAlone({ ...alone, dependencies: {} }, ZOD), false);
});

test('a schema made through the door carries the version of zod that package.json names and the lockfile holds', async () => {
  const { major, minor, patch } = door.z.string()._zod.version;
  const version = `${major}.${minor}.${patch}`;
  const { dependencies } = await read();
  assert.equal(version, dependencies[ZOD]);
  assert.equal(version, locked().dependencies[ZOD]?.version);
});
