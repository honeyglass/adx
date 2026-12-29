import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { z as zTest } from 'zod-test-only';
import * as door from '@honeyglass/adx/zod';
import { scratch } from '../utils/program.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

const UTILS = '@honeyglass/utils';
const ZOD = 'zod';
const ZOD_TEST = 'zod-test-only';
const COPY = /^npm:zod@(\d+\.\d+\.\d+)$/;
const PINNED = /^github:honeyglass\/utils#([0-9a-f]{40})$/;

const Named = z.record(z.string(), z.string());
const Package = z.object({
  dependencies: Named,
  peerDependencies: Named,
  devDependencies: Named,
  optionalDependencies: Named.optional(),
});
const Installed = z.object({ name: z.string() });
const Locked = z.record(z.string(), z.object({ version: z.string(), resolved: z.string() }));
const Listed = z.tuple([z.object({ dependencies: Locked, devDependencies: Locked })]);

const read = async (root = ROOT) =>
  Package.parse(JSON.parse(await readFile(join(root, 'package.json'), 'utf8')));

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

function anotherZodForTests(names: Names) {
  const version = COPY.exec(names.devDependencies[ZOD_TEST] ?? '')?.[1];
  const others = {
    ...names.dependencies,
    ...names.peerDependencies,
    ...names.optionalDependencies,
  };
  return (
    version !== undefined && version !== names.dependencies[ZOD] && ZOD_TEST in others === false
  );
}

async function underEntriesAlone(root: string, name: string, entries: readonly string[]) {
  const groups = Object.values(await read(root)).map(group => Object.keys(group ?? {}));
  for (const entry of new Set(groups.flat())) {
    const text = await readFile(join(root, 'node_modules', entry, 'package.json'), 'utf8');
    const installed = Installed.parse(JSON.parse(text));
    if (installed.name === name && entries.includes(entry) === false) return false;
  }
  return true;
}

const versionOf = ({ major, minor, patch }: { major: number; minor: number; patch: number }) =>
  `${major}.${minor}.${patch}`;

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
  const version = versionOf(door.z.string()._zod.version);
  const { dependencies } = await read();
  assert.equal(version, dependencies[ZOD]);
  assert.equal(version, locked().dependencies[ZOD]?.version);
});

test('the package zod is installed by the entries zod and zod-test-only alone', async () => {
  assert.equal(await underEntriesAlone(ROOT, ZOD, [ZOD, ZOD_TEST]), true);
});

test('refuses another entry of any group that installs zod, however the entry names it', async t => {
  const root = await scratch(t);
  const names = {
    dependencies: { [ZOD]: '4.6.7' },
    peerDependencies: {},
    devDependencies: { [ZOD_TEST]: 'npm:zod@4.6.5', prettier: '3.10.3' },
  };
  const packages = { [ZOD]: ZOD, [ZOD_TEST]: ZOD, prettier: 'prettier', another: ZOD };
  await install(root, names, packages);
  assert.equal(await underEntriesAlone(root, ZOD, [ZOD, ZOD_TEST]), true);
  const tarball = 'https://registry.npmjs.org/zod/-/zod-4.6.4.tgz';
  for (const more of [
    { dependencies: { ...names.dependencies, another: 'github:colinhacks/zod' } },
    { devDependencies: { ...names.devDependencies, another: 'npm:zod@4.6.4' } },
    { peerDependencies: { another: 'npm:zod' } },
    { optionalDependencies: { another: tarball } },
  ]) {
    await install(root, { ...names, ...more }, packages);
    const alone = await underEntriesAlone(root, ZOD, [ZOD, ZOD_TEST]);
    assert.equal(alone, false, JSON.stringify(more));
  }
});

async function install(root: string, names: Names, packages: Record<string, string>) {
  await writeFile(join(root, 'package.json'), JSON.stringify(names));
  for (const [entry, name] of Object.entries(packages)) {
    const directory = join(root, 'node_modules', entry);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'package.json'), JSON.stringify({ name }));
  }
}

test('package.json names the zod of the tests as a dev dependency alone, at an exact version that is not the one of zod', async () => {
  assert.equal(anotherZodForTests(await read()), true);
  assert.notEqual(versionOf(zTest.string()._zod.version), versionOf(door.z.string()._zod.version));
});

test('refuses the zod of the tests at the version of zod, at a range, under another entry and as no dev dependency', () => {
  const names = {
    dependencies: { [ZOD]: '4.6.7' },
    peerDependencies: {},
    devDependencies: { [ZOD_TEST]: 'npm:zod@4.6.5' },
  };
  const copy = names.devDependencies;
  assert.equal(anotherZodForTests(names), true);
  for (const spec of ['npm:zod@4.6.7', 'npm:zod@^4.6.5', 'npm:zod', '4.6.5']) {
    const devDependencies = { [ZOD_TEST]: spec };
    assert.equal(anotherZodForTests({ ...names, devDependencies }), false, spec);
  }
  assert.equal(anotherZodForTests({ ...names, optionalDependencies: copy }), false);
  assert.equal(anotherZodForTests({ ...names, peerDependencies: copy }), false);
  assert.equal(
    anotherZodForTests({ ...names, dependencies: { ...names.dependencies, ...copy } }),
    false,
  );
  assert.equal(anotherZodForTests({ ...names, devDependencies: {} }), false);
});
