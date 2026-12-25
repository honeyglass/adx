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
export declare function started(file: string, args: readonly string[], start: Start): Promise<Ended>;
