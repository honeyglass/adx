/**
 * One process that leads a group of its own, so it ends with everything in that group.
 *
 * Start, Ended, started: what a process starts with, how it ended and what it wrote, and the
 * start itself.
 *
 * The process leads a process group of its own: when it ends, or when it does not end in time,
 * the whole group is killed, so a child it left in the group does not run on. From then on the
 * start waits PIPES_MS for what was written and no longer, so it answers at the end of the
 * process or of its time whatever a descendant does: a child that left the group, such as a
 * daemon, is not killed and may hold the output open as long as it lives. A process killed
 * after its time answers no exit code and says that it was late. stdin holds the given text,
 * else it ends at once. Of each stream the last `keep` bytes are kept, so a program that writes
 * without end costs no more than that. The file is started as it is given, never looked up: a
 * caller passes an absolute path, or a name it wants found in the PATH of `env`.
 *
 * @example const ended = await started('/usr/bin/soffice', ['--version'], { cwd, env: {}, stdin: null, ms: 10_000, keep: 65_536 });
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';
import type { Readable } from 'node:stream';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import { hold } from './run.held.ts';
import { PIPES_MS } from './limits.ts';

/** `ms` is the longest the process may run; `keep` the most bytes kept of each stream. */
export type Start = {
  cwd: string;
  env: Readonly<Record<string, string>>;
  stdin: string | null;
  ms: number;
  keep: number;
};

/**
 * `exit` and `signal` as the system reports them, both null for a process that was not seen to
 * end; `late` for a process stopped after its time.
 */
export type Ended = {
  exit: number | null;
  signal: string | null;
  late: boolean;
  out: string;
  err: string;
  /** The milliseconds from the start to the end of the process and of the wait for its streams. */
  ms: number;
};

/**
 * @param file - the program, started as given
 * @param args - its arguments
 * @param start - its directory, its variables, its stdin and its limits
 * @returns how the process ended, and the end of what it wrote
 * @throws the error of the system for a process that did not start
 */
export async function started(file: string, args: readonly string[], start: Start): Promise<Ended> {
  const began = performance.now();
  const child = spawn(file, [...args], { cwd: start.cwd, env: { ...start.env }, detached: true });
  const release = hold(() => endGroup(child.pid));
  const out = tail(child.stdout, start.keep);
  const err = tail(child.stderr, start.keep);
  const cut = Promise.withResolvers<undefined>();
  let late = false;
  let grace: NodeJS.Timeout | undefined;
  // The group goes with the program, and the wait for the pipes gets its end: the timer first,
  // then one more turn of the loop, so what lies in a pipe by then is still read.
  const over = () => {
    release();
    grace ??= setTimeout(() => setImmediate(() => cut.resolve(undefined)), PIPES_MS);
  };
  const timer = setTimeout(() => {
    late = true;
    over();
  }, start.ms);
  child.once('exit', () => {
    clearTimeout(timer);
    over();
  });
  child.stdin.end(start.stdin ?? undefined);
  const closed = new AbortController();
  const { error } = await $try(() =>
    Promise.race([once(child, 'close', { signal: closed.signal }), cut.promise]),
  );
  clearTimeout(timer);
  clearTimeout(grace);
  closed.abort();
  // A pipe a child outside the group still holds is read no further.
  child.stdout.destroy();
  child.stderr.destroy();
  release();
  if (error !== null) throw error;
  return {
    exit: child.exitCode,
    signal: child.signalCode,
    late,
    out: out(),
    err: err(),
    ms: performance.now() - began,
  };
}

/**
 * The end of a stream as text: chunks before the last `keep` bytes are dropped as they come.
 * A pipe the system closes with an error ends as one that closed, with what was read.
 *
 * @returns the function that answers the text kept so far
 */
function tail(stream: Readable, keep: number) {
  const chunks: Buffer[] = [];
  let size = 0;
  stream.on('error', () => undefined);
  stream.on('data', (chunk: unknown) => {
    if (Buffer.isBuffer(chunk) === false) return;
    chunks.push(chunk);
    size += chunk.length;
    let [first] = chunks;
    while (first !== undefined && size - first.length >= keep) {
      size -= first.length;
      chunks.shift();
      [first] = chunks;
    }
  });
  return () => {
    const kept = Buffer.concat(chunks);
    return kept.subarray(Math.max(0, kept.length - keep)).toString('utf8');
  };
}

/**
 * The program leads a group of its own, so SIGKILL to the group ends what it started in it. A
 * group that is gone, or a program that never started, leaves nothing to end.
 */
function endGroup(pid: number | undefined) {
  if (pid !== undefined) trySync$(() => process.kill(-pid, 'SIGKILL'));
}
