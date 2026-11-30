import type { Fake, Program, Ran } from '../core/index.ts';
import type { Tool } from '../tool/index.ts';
/** A tool tool() made; `N` names its roots, which a seed takes. */
export interface Checked<N extends string = string> extends Tool<N> {
}
/** What only the test knows of a tool's surroundings, for run() and for conformance. */
export interface Samples<N extends string = string> {
    /** The fakes that answer in place of the servers of their remotes, and of the programs. */
    fakes?: Fake[];
    /** The variables of the call; none of the process reaches it. */
    env?: Record<string, string>;
    /**
     * One folder of files per root, by the root's name, copied into the folder of that root. A
     * root without one starts empty; a name that is no root of the tool is refused.
     */
    seed?: {
        readonly [K in N]?: string;
    };
    /**
     * The repository's SKILL.md, relative to the test's working folder. Only the check "agent skill"
     * reads it, for a tool that names a `skill`.
     */
    skillFile?: string;
}
/** What run() reads of the surroundings of a call. */
export interface RunOptions<N extends string = string> extends Samples<N> {
    /** The working directory of the call. Without it, a fresh scratch folder. */
    cwd?: string;
    /** The text the call reads from stdin, or `null` when nothing is piped in. Default `null`. */
    stdin?: string | null;
    /** Whether stdout is a terminal: `true` answers text, `false` JSON. Default `false`. */
    tty?: boolean;
    /**
     * The programs that really run in this call, for a check against the real program. Any other
     * program of the tool runs only as its fake (decision 106).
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
export declare function run<N extends string>(tool: Checked<N>, argv: readonly string[], options?: RunOptions<NoInfer<N>>): Promise<Ran>;
