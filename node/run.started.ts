import { spawn } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';
import type { Readable } from 'node:stream';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import { hold } from './run.held.ts';
import { PIPES_MS } from './limits.ts';

export type Start = {
  cwd: string;
  env: Readonly<Record<string, string>>;
  stdin: string | null;
  ms: number;
  keep: number;
};

export type Ended = {
  exit: number | null;
  signal: string | null;
  late: boolean;
  out: string;
  err: string;
  ms: number;
};

export async function started(file: string, args: readonly string[], start: Start): Promise<Ended> {
  const began = performance.now();
  const child = spawn(file, [...args], { cwd: start.cwd, env: { ...start.env }, detached: true });
  const release = hold(() => endGroup(child.pid));
  const out = tail(child.stdout, start.keep);
  const err = tail(child.stderr, start.keep);
  const cut = Promise.withResolvers<undefined>();
  let late = false;
  let grace: NodeJS.Timeout | undefined;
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

function endGroup(pid: number | undefined) {
  if (pid !== undefined) trySync$(() => process.kill(-pid, 'SIGKILL'));
}
