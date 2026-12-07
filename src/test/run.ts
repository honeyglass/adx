/**
 * One whole call of a tool in the process of the test, from the arguments to the exit code.
 *
 * Checked, Samples, RunOptions, run: what run() takes as the tool and as the surroundings, and
 * run() itself.
 *
 * run() and main() go through the same call, so the answer, the text form and the exit code are
 * the program's; only the surroundings come from the options: stdin, the variables, the mocks of
 * remotes and programs, the programs that really run, the working directory, and a fresh data directory with the seed copied in. What a handler writes with console
 * stands before the answer in stdout and stderr, as in the program.
 *
 * @example const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], { tty: true });
 */
import { RefusalError } from '@honeyglass/utils/ts';
import type { Mock, Program, Ran } from '../core/index.ts';
import { captured, tokensOf } from '../node/index.ts';
import { call, inScratch, specOf } from '../tool/index.ts';
import type { Tool } from '../tool/index.ts';

/** A tool tool() made; `N` names its roots, which a seed takes. */
export interface Checked<N extends string = string> extends Tool<N> {}

/** What only the test knows of a tool's surroundings, for run() and for conformance. */
export interface Samples<N extends string = string> {
  /** The mocks that answer in place of the servers of their remotes, and of the programs. */
  mocks?: Mock[];
  /** The variables of the call; none of the process reaches it. */
  env?: Record<string, string>;
  /**
   * One directory of files per root, by the root's name, copied into the directory of that root. A
   * root without one starts empty; a name that is no root of the tool is refused.
   */
  seed?: { readonly [K in N]?: string };
  /**
   * The repository's SKILL.md, relative to the test's working directory. Only the check "agent skill"
   * reads it, for a tool that names a `skill`.
   */
  skillFile?: string;
}

/** What run() reads of the surroundings of a call. */
export interface RunOptions<N extends string = string> extends Samples<N> {
  /** The working directory of the call. Without it, a fresh scratch directory. */
  cwd?: string;
  /** The text the call reads from stdin, or `null` when nothing is piped in. Default `null`. */
  stdin?: string | null;
  /** Whether stdout is a terminal: `true` answers text, `false` JSON. Default `false`. */
  tty?: boolean;
  /**
   * The programs that really run in this call, for a check against the real program. Any other
   * program of the tool runs only as its mock.
   */
  programs?: Program[];
}

/**
 * @param tool - the value tool() returned
 * @param argv - the arguments after the program
 * @param options - the surroundings of the call
 * @returns the exit code, and what the call wrote to stdout and stderr
 * @throws a fix RefusalError for a tool that tool() did not make
 */
export async function run<N extends string>(
  tool: Checked<N>,
  argv: readonly string[],
  options: RunOptions<NoInfer<N>> = {},
): Promise<Ran> {
  const spec = specOf(tool);
  if (spec === undefined) {
    throw new RefusalError({
      kind: 'fix',
      step: 'run',
      reason: 'the tool was not made by tool() of this adx',
      next: 'pass the value that tool() returned',
    });
  }
  const piped = options.stdin ?? null;
  const stdin = async () => (piped === null ? null : { text: piped });
  const asked = { tokens: tokensOf(argv), tty: options.tty ?? false, stdin };
  const { data, out, err } = await inScratch(spec, options, around =>
    captured(() => call(spec, { ...around, ...asked })),
  );
  return {
    exitCode: data.exitCode,
    stdout: `${out}${data.stdout}`,
    stderr: `${err}${data.stderr}`,
  };
}
