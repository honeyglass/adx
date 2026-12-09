/** What one check of conformance found: a failure, a todo, or neither, which meets its rule. */
export type Outcome = {
    /** `call` holds the words of the call that showed the first finding, when one showed it. */
    failed?: {
        reason: string;
        next: string;
        findings: readonly string[];
        call?: readonly string[];
    };
    /** Why the check did not run, or ran only in part, such as for a command with no example. */
    todo?: string;
    /** Why the check found nothing to call, such as no effect for the dry runs. */
    idle?: string;
    /** For a check of something a tool may lack, such as the skill: whether the tool has it. */
    subject?: boolean;
};
/**
 * A line not met also holds its first finding, what to do, and the words of the call that showed
 * it, if one did.
 */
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
/**
 * @param outcomes - the outcome of each check of conformance, by its name
 * @returns one line per rule: not met when a check failed, else not probed when one did not run
 * in full or every one found nothing to call, else met, or named and none named for the skill
 */
export declare function ruleLines(outcomes: ReadonlyMap<string, Outcome>): RuleLine[];
