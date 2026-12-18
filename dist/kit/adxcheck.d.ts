import type { Ran } from '#core';
/**
 * One call of adxcheck, in one of its two modes, report and run.
 *
 * `adxcheck report [options] -- <command line>` answers one line per Agent DX rule and exits 0.
 * `adxcheck run` refuses with exit 1, one issue per rule that is not met, each with the call
 * that showed it in its message; with every probed rule met it answers the same lines and exits 0.
 * The options are the samples of conformance that a command line can give: `--env NAME=value`,
 * repeatable, `--seed ROOT=directory`, repeatable, one per root, `--skill-file <path>`, and
 * `--output`. adxcheck answers as a tool of adx does: JSON when piped, text at a terminal or with
 * `--output text`, and called alone or with `--help`, what it takes.
 *
 * @param args - the arguments after the program
 * @param options - the surroundings of the call
 * @returns the exit code and what adxcheck writes to stdout and stderr; it never rejects
 */
export declare function adxcheck(args: readonly string[], options?: {
    /** Whether stdout is a terminal: `true` answers text, `false` JSON. Default `false`. */
    tty?: boolean;
}): Promise<Ran>;
