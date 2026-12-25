import { CHAIN_LIMIT } from "./limits.js";
export function firstIn(error, pick) {
    return pickIn(error, pick, 0);
}
function pickIn(link, pick, depth) {
    if (depth === CHAIN_LIMIT)
        return undefined;
    if (typeof link !== 'object' || link === null)
        return undefined;
    const picked = pick(link);
    if (picked !== undefined)
        return picked;
    return pickIn('cause' in link ? link.cause : undefined, pick, depth + 1);
}
export const isHttpResponse = (link) => 'status' in link &&
    isStatus(link.status) &&
    'headers' in link &&
    typeof link.headers === 'object' &&
    link.headers !== null;
const isStatus = (value) => typeof value === 'number' && Number.isInteger(value) && value >= 100 && value <= 599;
