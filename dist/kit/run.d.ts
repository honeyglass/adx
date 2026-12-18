import type { Program, Ran, Samples } from '#core';
import type { Tool } from '#tool';
export type { Samples } from '#core';
/** What run() reads of the surroundings of a call. */
export interface RunOptions<RootName extends string = string> extends Samples<RootName> {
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
export declare function run<RootName extends string>(tool: Tool<RootName>, argv: readonly string[], options?: RunOptions<NoInfer<RootName>>): Promise<Ran>;
