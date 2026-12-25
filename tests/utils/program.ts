import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { text } from 'node:stream/consumers';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

export const PROTO = fileURLToPath(new URL('../../proto', import.meta.url));

const TIMEOUT_MS = 10_000;

export type Ran = { exitCode: number | null; stdout: string; stderr: string };

export type Call = {
  home: string;
  env?: Record<string, string>;
  stdin?: string | Uint8Array;
  gone?: boolean;
};

export async function program(file: string, argv: readonly string[], call: Call): Promise<Ran> {
  const env = { PATH: process.env.PATH, HOME: call.home, ...call.env };
  const options = { cwd: call.home, env, timeout: TIMEOUT_MS, killSignal: 'SIGKILL' as const };
  const child = spawn(process.execPath, [file, ...argv], options);
  child.stdin.end(call.stdin);
  if (call.gone === true) child.stdout.destroy();
  const [stdout, stderr, [exitCode, signal]] = await Promise.all([
    call.gone === true ? '' : text(child.stdout),
    text(child.stderr),
    once(child, 'close'),
  ]);
  assert.equal(signal, null, `${file} ${argv.join(' ')} ran past ${TIMEOUT_MS} ms and was killed`);
  return { exitCode, stdout, stderr };
}

export async function scratch(t: TestContext) {
  const directory = await mkdtemp(join(tmpdir(), 'adx-e2e-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}
