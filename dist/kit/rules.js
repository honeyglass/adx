import { RULES } from "./limits.js";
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
