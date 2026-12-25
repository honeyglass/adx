export type Outcome = {
    failed?: {
        reason: string;
        next: string;
        findings: readonly string[];
        call?: readonly string[];
    };
    todo?: string;
    idle?: string;
    subject?: boolean;
};
export type RuleLine = {
    rule: string;
    status: 'met' | 'not met' | 'not probed' | 'named' | 'none named';
    reason?: string;
    finding?: string;
    next?: string;
    call?: readonly string[];
};
export type Rule = {
    rule: string;
    checks: readonly string[];
    unprobed?: string;
};
export declare function ruleLines(outcomes: ReadonlyMap<string, Outcome>): RuleLine[];
