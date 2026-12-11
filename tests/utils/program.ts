/**
 * One call of a proto tool as a real program, for the e2e tests.
 *
 * Call, Ran, program: what a call gets, what it wrote and its exit code, and the call itself.
 * scratch: a fresh directory for one test, removed after it.
 * PROTO: the directory of the proto tools.
 *
 * The program runs with no environment but PATH and HOME, so no variable of the person, such
 * as HELLO_HOME, reaches it, and its data directory of `~` lies in the test's scratch directory.
 * It runs in its home directory unless the call names another. stdin is a pipe that holds the
 * given text, else nothing, and stdout is a pipe, so every answer is JSON. A call that does not
 * end in time is killed, and its test fails. With `gone`, the reader of stdout leaves before the
 * program writes, as `| true` does.
 *
 * @example const { exitCode, stdout } = await program(join(PROTO, 'hello.ts'), ['greet'], { home });
 */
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

/** Ten seconds, far beyond the tenth of a second one call takes, so only a hang reaches it. */
const TIMEOUT_MS = 10_000;

export type Ran = { exitCode: number | null; stdout: string; stderr: string };

export type Call = {
  /** The home directory of the call, so `~/.hello` lies below it. */
  home: string;
  /** The working directory of the call; without it, the home directory. */
  cwd?: string;
  /** Node's options before the file, such as --test-reporter=tap. */
  nodeOptions?: readonly string[];
  /** The longest run in milliseconds; without it, TIMEOUT_MS, which only a hang reaches. */
  timeout?: number;
  /** More variables, such as SHIP_URL. */
  env?: Record<string, string>;
  /** The text or bytes piped into stdin; without them, stdin ends at once. */
  stdin?: string | Uint8Array;
  /** Closes the reading end of stdout at once, so the program writes into a closed pipe. */
  gone?: boolean;
};

/**
 * @param file - the absolute path of the .ts file Node runs
 * @param argv - the arguments after the file
 * @param call - the home directory, the working directory, Node's options, the longest run, and
 * more variables
 * @returns the exit code and what the call wrote to stdout and stderr
 */
export async function program(file: string, argv: readonly string[], call: Call): Promise<Ran> {
  const env = { PATH: process.env.PATH, HOME: call.home, ...call.env };
  const timeout = call.timeout ?? TIMEOUT_MS;
  const options = { cwd: call.cwd ?? call.home, env, timeout, killSignal: 'SIGKILL' as const };
  const child = spawn(process.execPath, [...(call.nodeOptions ?? []), file, ...argv], options);
  child.stdin.end(call.stdin);
  if (call.gone === true) child.stdout.destroy();
  const [stdout, stderr, [exitCode, signal]] = await Promise.all([
    call.gone === true ? '' : text(child.stdout),
    text(child.stderr),
    once(child, 'close'),
  ]);
  assert.equal(signal, null, `${file} ${argv.join(' ')} ran past ${timeout} ms and was killed`);
  return { exitCode, stdout, stderr };
}

/** A fresh directory that the test `t` removes when it ends. */
export async function scratch(t: TestContext) {
  const directory = await mkdtemp(join(tmpdir(), 'adx-e2e-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}
