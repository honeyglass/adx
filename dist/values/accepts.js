import { $try, RefusalError } from '@honeyglass/utils/ts';
import { isHeld } from '#core';
import { asked } from "./ask.js";
import { isListed, judged, needsRefused } from "./outside.js";
export async function accepts(command, carried, beside, listed) {
    const taken = {};
    const open = new Set(Object.keys(carried.given));
    const seen = new Map();
    let call = beside;
    let progress = true;
    while (open.size > 0 && progress) {
        progress = false;
        for (const field of [...open]) {
            const together = withField(call, carried, field);
            const { refused, accepted } = await checkedWith(command, field, call, together, listed);
            const standing = (seen.get(field) ?? []).filter(name => accepted.includes(name) === false);
            if (refused.length + standing.length > 0) {
                seen.set(field, [...refused, ...standing]);
                continue;
            }
            taken[field] = carried.given[field];
            open.delete(field);
            call = together;
            progress = true;
        }
    }
    return taken;
}
const withField = (call, carried, field) => ({
    given: { ...call.given, [field]: carried.given[field] },
    checked: Object.hasOwn(carried.checked, field)
        ? { ...call.checked, [field]: carried.checked[field] }
        : call.checked,
});
async function checkedWith(command, field, call, together, listed) {
    const before = await judged(command, call, ask);
    if ((await takes(command, field, together.given[field], before.accepted)) === false)
        return { refused: [field], accepted: [] };
    const after = await judged(command, together, ask);
    const refused = [...Object.keys(before.accepted), field]
        .filter(name => Object.hasOwn(together.checked, name))
        .filter(name => Object.hasOwn(after.accepted, name) === false)
        .filter(name => after.unknown.has(name) === false);
    const accepted = [...Object.keys(after.accepted), field];
    if (listed === undefined)
        return { refused, accepted };
    if ((await refuses(command, listed, before)) !== false)
        return { refused, accepted };
    switch (await refuses(command, listed, after)) {
        case true:
            return { refused: [...refused, listed], accepted };
        case false:
            return { refused, accepted: [...accepted, listed] };
        default:
            return { refused, accepted };
    }
}
async function refuses(command, listed, { accepted, unknown }) {
    const answer = await ask(command, listed, accepted);
    switch (answer.kind) {
        case 'held':
            return undefined;
        case 'refused':
            return true;
        case 'requires':
            return needsRefused(answer.fields, unknown) ? true : undefined;
        default:
            return false;
    }
}
const ask = async (...question) => {
    const { data, error } = await $try(() => asked(...question));
    if (error === null)
        return data;
    if (isHeld(error))
        return { kind: 'held' };
    if (error instanceof RefusalError === false)
        throw error;
    switch (error.kind) {
        case 'fix':
        case 'retry':
        case 'ask':
        case 'blocked':
            return { kind: 'refused' };
        case 'bug':
            throw error;
        default:
            error.kind;
            throw error;
    }
};
async function takes(command, field, value, accepted) {
    const answer = await ask(command, field, accepted);
    switch (answer.kind) {
        case 'values':
            return Array.isArray(value)
                ? value.every(item => isListed(item, answer.values))
                : isListed(value, answer.values);
        case 'existing':
            return (isListed(value, answer.names.map(name => ({ value: name }))) === false);
        case 'none':
            return true;
        default:
            return false;
    }
}
