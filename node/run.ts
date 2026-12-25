import {
  accessSync,
  chmodSync,
  constants,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import type { Laid, Programs, RunBroken, RunCall, RunEnded, RunPart, RunResult } from '#core';
import { disk } from './disk.ts';
import { watched } from './run.held.ts';
import { started } from './run.started.ts';
import type { Ended } from './run.started.ts';
import { OWNER_MODE, UNESCAPED_PATH } from './limits.ts';

export const programs: Programs = {
  installed: paths => paths.find(runs),
  directoryOf: file => dirname(realpathSync.native(file)),
  run,
};

function runs(path: string) {
  if (isAbsolute(path) === false) return false;
  const found = trySync$(() => {
    accessSync(path, constants.X_OK);
    return statSync(path).isFile();
  });
  return found.error === null && found.data;
}

async function run(call: RunCall): Promise<RunResult> {
  const temp = trySync$(() => realpathSync.native(tmpdir()));
  if (temp.error !== null) return brokenBy(temp.error, 'finding the temp directory of the system');
  if (UNESCAPED_PATH.test(temp.data) === false) return { unfit: true };
  const made = trySync$(() => mkdtempSync(join(temp.data, 'adx-run-')));
  if (made.error !== null) return brokenBy(made.error, 'making the directory of the run');
  const directory = made.data;
  const release = watched(() => cleared(directory));
  const ran = await $try(() => ranIn(directory, call));
  const removed = trySync$(release);
  if (ran.error !== null) throw ran.error;
  if (removed.error !== null) return brokenBy(removed.error, 'removing the directory of the run');
  return ran.data;
}

function cleared(directory: string) {
  owned(directory);
  rmSync(directory, { recursive: true, force: true });
}

// lstat, not stat: a program may leave a link, and its target outside the tree keeps its rights.
function owned(path: string) {
  trySync$(() => {
    const stats = lstatSync(path);
    if (stats.isDirectory() === false) return;
    if ((stats.mode & OWNER_MODE) !== OWNER_MODE)
      chmodSync(path, (stats.mode & 0o7777) | OWNER_MODE);
    for (const name of readdirSync(path)) owned(join(path, name));
  });
}

async function ranIn(directory: string, call: RunCall): Promise<RunResult> {
  const args: string[] = [];
  for (const parts of call.args) {
    const arg = textOf(directory, parts);
    if (typeof arg !== 'string') return arg;
    args.push(arg);
  }
  const env: Record<string, string> = {};
  for (const [name, parts] of Object.entries(call.env)) {
    const value = textOf(directory, parts);
    if (typeof value !== 'string') return value;
    env[name] = value;
  }
  const places = call.inputs.map(entry => entry.path);
  const outside = [call.target, ...places].find(
    path => placeIn(directory, path, false) === undefined,
  );
  if (outside !== undefined) return { outside };
  const shared = nested(places);
  if (shared !== undefined) return shared;
  for (const entry of call.inputs) {
    const refused = laid(directory, entry, 'wx');
    if (refused !== undefined) return refused;
  }
  const played = await playedIn(directory, { args, env }, call);
  if ('exit' in played === false) return played;
  const target = targetFrom(directory, call.target, call.limit);
  if (target instanceof Uint8Array === false && typeof target !== 'string') return target;
  return {
    ...played,
    out: named(played.out, directory),
    err: named(played.err, directory),
    target,
  };
}

function textOf(directory: string, parts: readonly RunPart[]): string | RunBroken {
  const texts: string[] = [];
  for (const part of parts) {
    const text = typeof part === 'string' ? part : placeIn(directory, part.inside, true);
    if (text === undefined) return { outside: typeof part === 'string' ? '' : part.inside };
    texts.push(text);
  }
  return texts.join('');
}

async function playedIn(
  directory: string,
  given: { args: readonly string[]; env: Readonly<Record<string, string>> },
  call: RunCall,
): Promise<Ended | RunBroken> {
  const { play } = call;
  if ('file' in play) {
    const start = { cwd: directory, env: given.env, stdin: null, ms: call.ms, keep: call.keep };
    const { data, error } = await $try(() => started(play.file, given.args, start));
    return error === null ? data : { unstarted: codeOf(error), original: error };
  }
  const quiet = { signal: null, late: false, out: '', err: '', ms: 0 };
  if ('leaves' in play) {
    const left = play.leaves.map(entry => entry.path);
    const outside = left.find(path => placeIn(directory, path, false) === undefined);
    if (outside !== undefined) return { outside, mock: true };
    const directories = call.inputs
      .filter(entry => 'bytes' in entry === false)
      .map(entry => entry.path);
    const taken = left.find(path => directories.includes(path));
    if (taken !== undefined) return { below: taken, above: taken, mock: true };
    const shared = nested([...new Set([...call.inputs.map(entry => entry.path), ...left])]);
    if (shared !== undefined) return { ...shared, mock: true };
    for (const entry of play.leaves) {
      const refused = laid(directory, entry, 'w');
      if (refused !== undefined) return refused;
    }
    return { ...quiet, exit: 0 };
  }
  if ('exit' in play) return { ...quiet, exit: play.exit, err: play.said };
  return { ...quiet, exit: null, signal: 'SIGKILL', late: true, ms: call.ms };
}

function laid(directory: string, entry: Laid, flag: 'w' | 'wx'): RunBroken | undefined {
  const { path } = entry;
  const absolute = placeIn(directory, path, false);
  if (absolute === undefined) return { outside: path };
  const done = trySync$(() => {
    if (wayIn(directory, path, true) === false) return false;
    if ('bytes' in entry) writeFileSync(absolute, entry.bytes, { flag, mode: 0o600 });
    else if ('link' in entry) symlinkSync(entry.link, absolute);
    else mkdirSync(absolute, { mode: 0o700 });
    return true;
  });
  if (done.error !== null)
    return brokenBy(done.error, `laying ${path} into the directory of the run`);
  return done.data ? undefined : { outside: path };
}

function targetFrom(
  directory: string,
  path: string,
  limit: number,
): RunEnded['target'] | RunBroken {
  const absolute = placeIn(directory, path, false);
  if (absolute === undefined) return { outside: path };
  const read = trySync$(() => {
    if (wayIn(directory, path, false) === false) return 'none';
    if (lstatSync(absolute, { throwIfNoEntry: false })?.isFile() !== true) return 'none';
    return disk.read(absolute, limit) ?? 'large';
  });
  if (read.error !== null)
    return brokenBy(read.error, `reading ${path} in the directory of the run`);
  return read.data;
}

function placeIn(directory: string, path: string, orDirectory: boolean) {
  if (path === '') return orDirectory ? directory : undefined;
  const parts = path.split('/');
  const names = parts.every(
    part => part !== '' && part !== '.' && part !== '..' && part.includes('\0') === false,
  );
  return names ? join(directory, ...parts) : undefined;
}

function nested(places: readonly string[]) {
  for (const above of places) {
    const below = places.find(place => place.startsWith(`${above}/`));
    if (below !== undefined) return { below, above };
  }
  return undefined;
}

// Each part of the way is a real directory, no link, so the place lies in the run's directory
// whatever the call linked in or the program left.
function wayIn(directory: string, path: string, make: boolean) {
  let at = directory;
  for (const part of path.split('/').slice(0, -1)) {
    at = join(at, part);
    const stats = lstatSync(at, { throwIfNoEntry: false });
    if (stats === undefined && make) mkdirSync(at, { mode: 0o700 });
    else if (stats?.isDirectory() !== true) return false;
  }
  return true;
}

const named = (text: string, directory: string) =>
  text.replaceAll(`${directory}/`, '').replaceAll(directory, '.');

const brokenBy = (error: Error, step: string): RunBroken => ({
  broken: step,
  code: codeOf(error),
  original: error,
});

const codeOf = (error: Error) =>
  'code' in error && typeof error.code === 'string' ? error.code : 'an error without a code';
