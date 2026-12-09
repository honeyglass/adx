/**
 * The Agent DX rules as the report of the test kit shows them: one line per rule, in the order of
 * the README, each made from the checks of conformance that cover it.
 *
 * Rule: one rule with the checks of conformance that cover it.
 * Outcome, RuleLine, ruleLines: what one check found, one line of the report, and all lines.
 *
 * Rule 7 needs to see which layer refused a call, 8 a judgement of the words of a hint, 9 a write
 * that fails halfway, and 11 a plan held against the file it writes. No probe does any of them, so
 * their lines say "not probed". So does a rule whose every check found nothing to call, such as the
 * dry runs of a tool without an effect: it met nothing, so it is not "met". The skill is the
 * author's (rule 6), so a tool without one has "none named", and one that passes the check is
 * "named", never "met".
 *
 * @example const lines = ruleLines(new Map([['raw JSON input', {}]]));
 */
import { RULES } from "./limits.js";
/**
 * @param outcomes - the outcome of each check of conformance, by its name
 * @returns one line per rule: not met when a check failed, else not probed when one did not run
 * in full or every one found nothing to call, else met, or named and none named for the skill
 */
export function ruleLines(outcomes) {
    return RULES.map(rule => lineOf(rule, outcomes));
}
function lineOf({ rule, checks, unprobed }, outcomes) {
    if (unprobed !== undefined)
        return { rule, status: 'not probed', reason: unprobed };
    const found = checks.map(check => ({ check, outcome: outcomes.get(check) }));
    const failed = found.find(({ outcome }) => outcome?.failed !== undefined)?.outcome?.failed;
    if (failed !== undefined) {
        const { reason, next, call, findings } = failed;
        const [finding] = findings;
        return {
            rule,
            status: 'not met',
            reason,
            next,
            ...(finding === undefined ? {} : { finding }),
            ...(call === undefined ? {} : { call }),
        };
    }
    const missing = found.find(({ outcome }) => outcome === undefined);
    if (missing !== undefined)
        return { rule, status: 'not probed', reason: `${missing.check} did not run` };
    const todos = found.flatMap(({ outcome }) => outcome?.todo ?? []);
    const todo = [...new Set(todos)].join('; ');
    if (todo !== '')
        return { rule, status: 'not probed', reason: todo };
    const [idle] = found.map(({ outcome }) => outcome?.idle);
    const idleAll = found.every(({ outcome }) => outcome?.idle !== undefined);
    if (idleAll && idle !== undefined)
        return { rule, status: 'not probed', reason: idle };
    const subject = found.find(({ outcome }) => outcome?.subject !== undefined)?.outcome?.subject;
    if (subject === undefined)
        return { rule, status: 'met' };
    return { rule, status: subject ? 'named' : 'none named' };
}
