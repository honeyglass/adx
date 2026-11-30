/**
 * The programs of the system, as node:child_process and node:fs give them.
 *
 * programs: the port program/ runs a declared program through (decision 105).
 *
 * A program is found only at a path it was given, absolute, never by a name in PATH. A run gets
 * a fresh folder in the real temp folder of the system, which only this user enters; adx writes
 * the files of the call into it and links its folders in, starts the program there with the
 * variables of the call and no other, reads one file back and removes the folder. The folder is
 * made only at a path that needs no escape, in an argument, a URL or an XML text. It is removed
 * on every way out: after the run, after a step the system refused, after an error
 * nobody expected, and on a signal or an exit of the process while the run is live (held.ts).
 * The process leads a group of its own, which ends with it or after its time (started.ts).
 *
 * The path of the folder stays in this file. A place of the call is relative to the folder, and
 * each is checked here, where its path is built: its parts are names, so it has no way up and
 * is not absolute, and no part of the way to it is a link, so nothing is written or read
 * through a folder the call linked in. What the program wrote comes back with every path of the
 * folder named relative to it, and a system error by its code and a place relative to the
 * folder.
 *
 * Left when the process itself is killed hard: the folder, and the program, which leads its own
 * group and runs to its own end.
 *
 * @example const result = await programs.run({ args, put, take: 'cv.pdf', limit, env, ms, keep, play: { file } });
 */
import {
  accessSync,
  constants,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import type {
  Laid,
  Programs,
  RunBroken,
  RunCall,
  RunEnded,
  RunPart,
  RunResult,
} from '../core/index.ts';
import { disk } from './disk.ts';
import { watched } from './held.ts';
import { started } from './started.ts';
import type { Ended } from './started.ts';

export const programs: Programs = {
  installed: paths => paths.find(runs),
  folderOf: file => dirname(realpathSync.native(file)),
  run,
};

// An allow-list: an absolute path, so nothing is looked up, at which a regular file stands that
// this user may run. Anything else, a system error on the way too, is no program.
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
  if (temp.error !== null) return brokenBy(temp.error, 'finding the temp folder of the system');
  if (UNESCAPED.test(temp.data) === false) return { unfit: true };
  const made = trySync$(() => mkdtempSync(join(temp.data, 'adx-run-')));
  if (made.error !== null) return brokenBy(made.error, 'making the folder of the run');
  const folder = made.data;
  const release = watched(() => rmSync(folder, { recursive: true, force: true }));
  const ran = await $try(() => ranIn(folder, call));
  const removed = trySync$(release);
  if (ran.error !== null) throw ran.error;
  if (removed.error !== null) return brokenBy(removed.error, 'removing the folder of the run');
  return ran.data;
}

/**
 * A property of the folder adx makes (decision 105): its path holds only the unreserved
 * characters of RFC 3986 section 2.3 and `/`, so it reads the same as a plain path, inside a URL
 * and inside an XML text, and an author who cannot read it has nothing to escape. The name adx
 * adds, `adx-run-` and the letters and digits of mkdtemp, keeps to it.
 */
const UNESCAPED = /^[A-Za-z0-9._~/-]+$/;

async function ranIn(folder: string, call: RunCall): Promise<RunResult> {
  const args: string[] = [];
  for (const parts of call.args) {
    const arg = textOf(folder, parts);
    if (typeof arg !== 'string') return arg;
    args.push(arg);
  }
  const env: Record<string, string> = {};
  for (const [name, parts] of Object.entries(call.env)) {
    const value = textOf(folder, parts);
    if (typeof value !== 'string') return value;
    env[name] = value;
  }
  // before anything starts, so a run that names no place inside the folder starts nothing
  if (placeIn(folder, call.take, false) === undefined) return { outside: call.take };
  for (const entry of call.put) {
    const refused = laid(folder, entry, 'wx');
    if (refused !== undefined) return refused;
  }
  const played = await playedIn(folder, { args, env }, call);
  if ('exit' in played === false) return played;
  const taken = takenFrom(folder, call.take, call.limit);
  if (taken instanceof Uint8Array === false && typeof taken !== 'string') return taken;
  return { ...played, out: named(played.out, folder), err: named(played.err, folder), taken };
}

// The parts of one argument or one variable joined, a place inside the folder by its path.
function textOf(folder: string, parts: readonly RunPart[]): string | RunBroken {
  const texts: string[] = [];
  for (const part of parts) {
    const text = typeof part === 'string' ? part : placeIn(folder, part.inside, true);
    if (text === undefined) return { outside: typeof part === 'string' ? '' : part.inside };
    texts.push(text);
  }
  return texts.join('');
}

// The start, or what a fake plays in its place.
async function playedIn(
  folder: string,
  given: { args: readonly string[]; env: Readonly<Record<string, string>> },
  call: RunCall,
): Promise<Ended | RunBroken> {
  const { play } = call;
  if ('file' in play) {
    const start = { cwd: folder, env: given.env, stdin: null, ms: call.ms, keep: call.keep };
    const { data, error } = await $try(() => started(play.file, given.args, start));
    return error === null ? data : { unstarted: codeOf(error), original: error };
  }
  const quiet = { signal: null, late: false, out: '', err: '', ms: 0 };
  if ('leaves' in play) {
    for (const entry of play.leaves) {
      const refused = laid(folder, entry, 'w');
      if (refused !== undefined) return refused;
    }
    return { ...quiet, exit: 0 };
  }
  if ('exit' in play) return { ...quiet, exit: play.exit, err: play.said };
  return { ...quiet, exit: null, signal: 'SIGKILL', late: true, ms: call.ms };
}

// `wx` for a file of the call, so no two entries share a place; a fake writes as a program does.
function laid(folder: string, entry: Laid, flag: 'w' | 'wx'): RunBroken | undefined {
  const { rel } = entry;
  const path = placeIn(folder, rel, false);
  if (path === undefined) return { outside: rel };
  const done = trySync$(() => {
    if (wayIn(folder, rel, true) === false) return false;
    if ('bytes' in entry) writeFileSync(path, entry.bytes, { flag, mode: 0o600 });
    else if ('link' in entry) symlinkSync(entry.link, path);
    else mkdirSync(path, { mode: 0o700 });
    return true;
  });
  if (done.error !== null) return brokenBy(done.error, `laying ${rel} into the folder of the run`);
  return done.data ? undefined : { outside: rel };
}

function takenFrom(folder: string, rel: string, limit: number): RunEnded['taken'] | RunBroken {
  const path = placeIn(folder, rel, false);
  if (path === undefined) return { outside: rel };
  const read = trySync$(() => {
    if (wayIn(folder, rel, false) === false) return 'none';
    if (lstatSync(path, { throwIfNoEntry: false })?.isFile() !== true) return 'none';
    return disk.read(path, limit) ?? 'large';
  });
  if (read.error !== null) return brokenBy(read.error, `reading ${rel} in the folder of the run`);
  return read.data;
}

/**
 * An allow-list: `rel` split at `/`, and each part is a name: not empty, not `.`, not `..`, and
 * with no NUL, which ends every path. So the place is relative and has no way up. `` is the
 * folder itself, for an argument only.
 *
 * @returns the path of the place, or undefined for a text that names none inside the folder
 */
function placeIn(folder: string, rel: string, orFolder: boolean) {
  if (rel === '') return orFolder ? folder : undefined;
  const parts = rel.split('/');
  const names = parts.every(
    part => part !== '' && part !== '.' && part !== '..' && part.includes('\0') === false,
  );
  return names ? join(folder, ...parts) : undefined;
}

/**
 * A property: every part of the way to a place is a real folder of the run, no link, so the
 * place lies in the folder whatever the call linked in or the program left. With `make`, a
 * folder of the way that is missing is made.
 *
 * @returns whether the way to the place leads through folders of the run alone
 */
function wayIn(folder: string, rel: string, make: boolean) {
  let at = folder;
  for (const part of rel.split('/').slice(0, -1)) {
    at = join(at, part);
    const stats = lstatSync(at, { throwIfNoEntry: false });
    if (stats === undefined && make) mkdirSync(at, { mode: 0o700 });
    else if (stats?.isDirectory() !== true) return false;
  }
  return true;
}

// Every path of the folder by its name in it, and the folder itself as `.`.
const named = (text: string, folder: string) =>
  text.replaceAll(`${folder}/`, '').replaceAll(folder, '.');

const brokenBy = (error: Error, step: string): RunBroken => ({
  broken: step,
  code: codeOf(error),
  original: error,
});

// The code of a system error, as Node names it; an error without one is said as such.
const codeOf = (error: Error) =>
  'code' in error && typeof error.code === 'string' ? error.code : 'an error without a code';
