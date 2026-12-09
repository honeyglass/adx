/**
 * One call of a tool as a real program, for the test kit's conformance with a command line.
 *
 * program: starts the command line with the arguments of the call as a process in the directories of
 * a scratch, and answers its exit code and what it wrote.
 *
 * The program sees no variable of the person: only PATH, so `node` is found, its home and temp
 * directories in the scratch, which no variable of the test replaces, and the variables the test
 * names. A word is a path only with a slash in it: the program, which is else looked up in PATH,
 * so a file named `node` is never run for `node`, and a file of the directory the test runs in,
 * such as bin/tracker.ts, made absolute, since the program runs in the working directory of the
 * scratch. Any other word, such as the value of an option, stays as it is. stdin holds the given text, else it
 * ends at once. The program leads a process group of its own, which ends with it or after
 * PROGRAM_MS (started.ts), and a killed call answers no exit code. The kit reads all the program
 * writes, since its answer is what the kit checks.
 *
 * @example const ran = await program(['node', 'bin/tracker.ts'], { argv: ['schema'], ...directories });
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { $try } from '@honeyglass/utils/ts';
import { fileNotFound, NOTHING_CHANGED, refusedWith } from '../core/index.ts';
import { PROGRAM_MS } from './limits.ts';
import { started } from './started.ts';

export type ProgramCall = {
  argv: readonly string[];
  cwd: string;
  home: string;
  tmp: string;
  env: Readonly<Record<string, string>>;
  stdin: string | null;
};

/**
 * @param words - the command line that starts the tool, such as ['node', 'bin/tracker.ts']
 * @param call - the arguments, the directories, the variables and stdin of the call
 * @returns the exit code, or null for a program that was killed, and what it wrote
 * @throws a refusal FILE_NOT_FOUND at `command` when the command line starts no program
 */
export async function program(words: readonly string[], call: ProgramCall) {
  const [first = '', ...rest] = words;
  const file = first.includes('/') ? resolve(first) : first;
  const args = rest.map(word => (word.includes('/') && existsSync(word) ? resolve(word) : word));
  // The kit's own directories win over a variable of the call.
  const env = { ...call.env, PATH: process.env.PATH ?? '', HOME: call.home, TMPDIR: call.tmp };
  const { data, error } = await $try(() =>
    started(file, [...args, ...call.argv], {
      cwd: call.cwd,
      env,
      stdin: call.stdin,
      ms: PROGRAM_MS,
      keep: Infinity,
    }),
  );
  if (error === null) return { exit: data.exit, out: data.out, err: data.err };
  const message = `the command line ${words.join(' ')} starts no program`;
  throw refusedWith([fileNotFound.at('command', message)], NOTHING_CHANGED, error);
}
