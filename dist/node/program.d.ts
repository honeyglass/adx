export type ProgramCall = {
    argv: readonly string[];
    cwd: string;
    home: string;
    tmp: string;
    env: Readonly<Record<string, string>>;
    stdin: string | null;
};
export declare function program(words: readonly string[], call: ProgramCall): Promise<{
    exit: number | null;
    out: string;
    err: string;
}>;
