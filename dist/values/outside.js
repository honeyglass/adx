import { notInListAt, withValues } from '#core';
import { asked } from "./ask.js";
import { listStepAt } from "./liststep.js";
import { missingIssues } from "./missing.js";
export async function outside(command, known) {
    const { issues, needed, accepted } = await judged(command, known, asked);
    const missing = await missingIssues(command, needed, { given: known.given, checked: accepted });
    return [...issues, ...missing];
}
export async function judged(command, known, ask) {
    // Only a field the caller gave: a default is the tool's own choice, and reaches a source as it is.
    const open = new Set(command
        .fields()
        .map(({ field }) => field)
        .filter(field => Object.hasOwn(known.given, field) && command.sourceOf(field) !== undefined));
    const accepted = Object.fromEntries(Object.entries(known.checked).filter(([field]) => open.has(field) === false));
    const issues = [];
    const needed = new Map();
    const unknown = new Set();
    let progress = true;
    while (open.size > 0 && progress) {
        progress = false;
        for (const field of [...open]) {
            const answer = await ask(command, field, accepted);
            const names = answer.kind === 'requires' ? answer.fields : [];
            if (names.some(name => open.has(name)))
                continue;
            open.delete(field);
            progress = true;
            if (answer.kind === 'refused')
                continue;
            if (answer.kind === 'held' || (names.length > 0 && needsRefused(names, unknown) === false)) {
                unknown.add(field);
                continue;
            }
            for (const name of names) {
                if (Object.hasOwn(known.given, name) || needed.has(name))
                    continue;
                needed.set(name, field);
            }
            const wrong = answer.kind === 'values' ? outsideOf(command, field, known, answer) : [];
            issues.push(...wrong);
            // Another source gets accepted values only, so a refused one reaches no server.
            if (names.length === 0 && wrong.length === 0)
                accepted[field] = known.checked[field];
        }
    }
    return { issues, needed, accepted, unknown };
}
export const needsRefused = (names, unknown) => names.some(name => unknown.has(name) === false);
function outsideOf(command, field, known, { values, afterHold }) {
    const value = known.checked[field];
    const placed = Array.isArray(value)
        ? value.map((item, index) => [[field, index], item])
        : [[[field], value]];
    return placed
        .filter(([, item]) => isListed(item, values) === false)
        .map(([path, item]) => {
        const refused = notInListAt(path, item);
        const issue = afterHold ? refused : withValues(refused, values);
        const step = listStepAt(command, issue, known.given);
        return step === undefined ? issue : issue.next(step);
    });
}
export function isListed(value, values) {
    const text = typeof value === 'number' ? `${value}` : value;
    return values.some(listed => listed.value === text);
}
