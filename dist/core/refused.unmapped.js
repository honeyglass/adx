/**
 * The issue adx gives an error that nobody mapped, as the guide's "Errors you did not map" says.
 *
 * issueOf: the issue of the first error along the chain that adx knows, else INTERNAL_ERROR.
 * PathError, pathErrorOf: a system error on a path, and the first one along the chain.
 *
 * Each error is known by its properties, not by its class: an HTTP response by its status and
 * headers, a system error on a path by its syscall, path and code, a network error by its code.
 *
 * @example const issue = issueOf(new TypeError('fetch failed', { cause }));
 */
import { firstIn, isHttpResponse } from "./refused.cause.js";
import { accessRefused, internalError, networkFailed, serverBusy, serverRefused, systemRefused, } from "./issues.js";
import { ACCESS_STATUSES, BUSY_STATUSES, NETWORK_CODES } from "./limits.js";
/**
 * @param error - any thrown value that is no refusal
 * @param about - what failed, such as the request `GET /apps`, which the message names first
 * @param after - what the message ends with, after its fixed parts, such as the seconds
 * @returns the issue of the first known error of its chain, or INTERNAL_ERROR with action bug
 */
export function issueOf(error, about, after = '') {
    const said = (text) => `${about === undefined ? '' : `${about}: `}${text}${after}`;
    const known = firstIn(error, link => knownIssue(link, said));
    return known ?? internalError.issue(said('the tool broke on an error it did not expect'));
}
function knownIssue(link, said) {
    if (isHttpResponse(link))
        return statusIssue(link.status, said);
    if (isPathError(link)) {
        return systemRefused.issue(said(`${link.syscall} of ${link.path} failed with ${link.code}`));
    }
    const network = networkOf(link);
    if (network === undefined)
        return undefined;
    return networkFailed.issue(said(`the server was not reached: ${network}`));
}
function statusIssue(status, said) {
    if (BUSY_STATUSES.has(status))
        return serverBusy.issue(said(`the server responded ${status}`));
    if (ACCESS_STATUSES.has(status)) {
        return accessRefused.issue(said(`the server refused access with ${status}`));
    }
    return serverRefused.issue(said(`the server responded ${status}`));
}
const isPathError = (link) => isText(link, 'syscall') && isText(link, 'path') && isText(link, 'code');
/**
 * @param error - any thrown value, such as a refusal that keeps a system error as its cause
 * @returns the first system error on a path along its chain, or undefined
 */
export const pathErrorOf = (error) => firstIn(error, link => (isPathError(link) ? link : undefined));
// A timeout of the network, timeoutError() of remote.ts, is a DOMException named TimeoutError,
// whose code is a number of the DOM, no code of the system, so its name tells it.
function networkOf(link) {
    if ('code' in link && typeof link.code === 'string' && NETWORK_CODES.has(link.code)) {
        return link.code;
    }
    if ('name' in link && link.name === 'TimeoutError')
        return 'a timeout';
    return undefined;
}
const isText = (link, key) => typeof Object.getOwnPropertyDescriptor(link, key)?.value === 'string';
