export type Failure = {
    reason: string;
    next: string;
    findings: string[];
};
export declare function skillFailure(skill: string, file: string | undefined): Promise<Failure | undefined>;
