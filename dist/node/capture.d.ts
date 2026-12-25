export declare function captured<Returned>(work: () => Promise<Returned>): Promise<{
    data: Returned;
    out: string;
    err: string;
}>;
