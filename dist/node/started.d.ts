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
export declare function started(file: string, args: readonly string[], start: Start): Promise<Ended>;
