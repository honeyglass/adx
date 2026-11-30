/**
 * One process that leads a group of its own, so it ends with everything it started.
 *
 * Start, Ended, started: what a process starts with, how it ended and what it wrote, and the
 * start itself.
 *
 * The process leads a process group of its own: when it ends, or when it does not end in time,
 * the whole group is killed, so a child it left cannot hold the pipes open or run on. A process
 * killed after its time answers no exit code and says that it was late. stdin holds the given
 * text, else it ends at once. Of each stream the last `keep` bytes are kept, so a program that
 * writes without end costs no more than that. The file is started as it is given, never looked
 * up: a caller passes an absolute path, or a name it wants found in the PATH of `env`.
 *
 * @example const ended = await started('/usr/bin/soffice', ['--version'], { cwd, env: {}, stdin: null, ms: 10_000, keep: 65_536 });
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';
import type { Readable } from 'node:stream';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import { hold } from './held.ts';

/** `ms` is the longest the process may run; `keep` the most bytes kept of each stream. */
export type Start = {
  cwd: string;
  env: Readonly<Record<string, string>>;
  stdin: string | null;
  ms: number;
  keep: number;
};

/** `exit` and `signal` as the system reports them; `late` for a process killed after its time. */
export type Ended = {
  exit: number | null;
  signal: string | null;
  late: boolean;
  out: string;
  err: string;
  /** The milliseconds from the start to the end of the process and of its streams. */
  ms: number;
};

/**
 * @param file - the program, started as given
 * @param args - its arguments
 * @param start - its folder, its variables, its stdin and its limits
 * @returns how the process ended, and the end of what it wrote
 * @throws the error of the system for a process that did not start
 */
export async function started(file: string, args: readonly string[], start: Start): Promise<Ended> {
  const began = performance.now();
  const child = spawn(file, [...args], { cwd: start.cwd, env: { ...start.env }, detached: true });
  const release = hold(() => endGroup(child.pid));
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    release();
  }, start.ms);
  // What the program started goes with it, so no child of it holds the pipes open.
  child.once('exit', release);
  child.stdin.end(start.stdin ?? undefined);
  const { data, error } = await $try(() =>
    Promise.all([
      tail(child.stdout, start.keep),
      tail(child.stderr, start.keep),
      once(child, 'close'),
    ]),
  );
  clearTimeout(timer);
  release();
  if (error !== null) throw error;
  const [out, err, [exit, signal]] = data;
  return {
    exit: typeof exit === 'number' ? exit : null,
    signal: typeof signal === 'string' ? signal : null,
    late,
    out,
    err,
    ms: performance.now() - began,
  };
}

// The end of a stream as text: chunks before the last `keep` bytes are dropped as they come.
async function tail(stream: Readable, keep: number) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    if (Buffer.isBuffer(chunk) === false) continue;
    chunks.push(chunk);
    size += chunk.length;
    let [first] = chunks;
    while (first !== undefined && size - first.length >= keep) {
      size -= first.length;
      chunks.shift();
      [first] = chunks;
    }
  }
  const kept = Buffer.concat(chunks);
  return kept.subarray(Math.max(0, kept.length - keep)).toString('utf8');
}

/**
 * The program leads a group of its own, so SIGKILL to the group ends what it started too. A group
 * that is gone, or a program that never started, leaves nothing to end.
 */
function endGroup(pid: number | undefined) {
  if (pid !== undefined) trySync$(() => process.kill(-pid, 'SIGKILL'));
}
