import { missingValue } from '#core';
import { asked } from "./ask.js";
import { listStep, optionText } from "./liststep.js";
import { missingIssues } from "./missing.js";
import { judged } from "./outside.js";
export async function listed(command, field, called) {
    const { issues, needed: before, accepted } = await judged(command, called, asked);
    const known = { given: called.given, checked: accepted };
    const [wrong, ...others] = [...issues, ...(await missingIssues(command, before, known))];
    if (wrong !== undefined)
        return { issues: [wrong, ...others] };
    const answer = await asked(command, field, known.checked);
    switch (answer.kind) {
        case 'values':
            return { values: answer.values };
        case 'existing':
            return { existing: answer.names };
        case 'requires': {
            const needed = new Map(answer.fields.map(name => [name, field]));
            const [first, ...rest] = await missingIssues(command, needed, known);
            return first === undefined ? { values: [] } : { issues: [first, ...rest] };
        }
        default:
            return { issues: [withoutValue(command, field, known)] };
    }
}
function withoutValue(command, field, known) {
    const issue = missingValue.at(field, `${optionText(command, field)} came without a value`);
    const step = listStep(command, field, known.given);
    return step === undefined ? issue : issue.next(step);
}
