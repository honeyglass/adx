import { callStep, missingValue, notInListAt, withValues } from '#core';
import { listedAnswer } from "./listed.js";
import { OUTPUT_FORMS, OUTPUT_OPTION } from "./limits.js";
import { repeatedOption } from "./issues.js";
export function formOf(tokens, tool) {
    const { rest, values } = taken(tokens);
    if (values.length === 0)
        return { tokens: rest, form: undefined };
    const [value, ...more] = values;
    const [issue, ...issues] = [
        ...(value === undefined || isForm(value) ? [] : [outside(value, tool)]),
        ...(value === undefined && rest.length > 0 ? [alone(tool)] : []),
        ...more.map(() => repeatedOption.at(OUTPUT_OPTION, `--${OUTPUT_OPTION} came twice`)),
    ];
    if (issue !== undefined)
        return { issues: [issue, ...issues] };
    if (value !== undefined && isForm(value))
        return { tokens: rest, form: value };
    return { answered: listedAnswer(OUTPUT_OPTION, { values: OUTPUT_FORMS }) };
}
function taken(tokens) {
    const rest = [];
    const values = [];
    let waiting = false;
    for (const token of tokens) {
        if (waiting && token.kind === 'positional') {
            values.push(token.value);
            waiting = false;
            continue;
        }
        if (waiting)
            values.push(undefined);
        waiting = token.kind === 'option' && token.name === OUTPUT_OPTION && token.inlineValue !== true;
        if (token.kind === 'option' && token.name === OUTPUT_OPTION && waiting === false) {
            values.push(token.value ?? '');
        }
        if (token.kind !== 'option' || token.name !== OUTPUT_OPTION)
            rest.push(token);
    }
    if (waiting)
        values.push(undefined);
    return { rest, values };
}
const listing = (tool) => callStep('lists the forms of the answer', [tool, `--${OUTPUT_OPTION}`]);
const outside = (value, tool) => withValues(notInListAt([OUTPUT_OPTION], value), OUTPUT_FORMS).next(listing(tool));
const alone = (tool) => {
    const message = `--${OUTPUT_OPTION} came without a value, and the call asks more than its forms`;
    return withValues(missingValue.at(OUTPUT_OPTION, message), OUTPUT_FORMS).next(listing(tool));
};
const isForm = (value) => OUTPUT_FORMS.some(form => form.value === value);
