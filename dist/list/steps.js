import { commandStep, isRecord } from '#core';
export function listSteps(listing, call, detail) {
    const nextCursor = isRecord(listing) ? listing.nextCursor : undefined;
    const items = isRecord(listing) ? listing.items : undefined;
    const page = typeof nextCursor === 'string' && nextCursor !== '' ? [pageStep(call, nextCursor)] : [];
    const keyed = Array.isArray(items) &&
        items.length > 0 &&
        items.every(item => isRecord(item) && call.key !== undefined && Object.hasOwn(item, call.key));
    const one = detail !== undefined && keyed ? [detailStep(detail, call.given)] : [];
    return [...page, ...one];
}
export const firstPage = (call) => commandStep(call.target, {}, {
    fromCall: call.given,
    options: fieldsOf(call),
    description: 'the first page',
});
function pageStep(call, cursor) {
    return commandStep(call.target, {}, {
        fromCall: call.given,
        options: { ...fieldsOf(call), cursor },
        description: 'the following page',
    });
}
const fieldsOf = (call) => call.fields === undefined ? {} : { fields: call.fields };
function detailStep(detail, given) {
    const fromCall = Object.fromEntries(Object.entries(given).filter(([key]) => key !== detail.field));
    return commandStep(detail.target, {}, { fromCall }).requires(detail.field);
}
