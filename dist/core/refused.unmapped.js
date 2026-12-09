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
import { accessRefused, internalError, networkFailed, serverBusy, serverRefused, systemRefused, } from "./codes.js";
/** The statuses a later call may pass: a definition, the guide's row of action retry. */
const BUSY_STATUSES = new Set([408, 429, 502, 503, 504]);
/** The statuses that refuse access: a definition, the guide's row of ACCESS_REFUSED. */
const ACCESS_STATUSES = new Set([401, 403]);
/**
 * The codes of no connection and of a timeout: a definition, from Node's common system errors
 * and dns codes (nodejs.org/api/errors.html, nodejs.org/api/dns.html), and the connect and
 * timeout errors of undici, which fetch keeps as its cause.
 */
const NETWORK_CODES = new Set([
    'ECONNABORTED',
    'ECONNREFUSED',
    'ECONNRESET',
    'EAI_AGAIN',
    'EHOSTUNREACH',
    'ENETUNREACH',
    'ENOTFOUND',
    'ETIMEDOUT',
    'UND_ERR_BODY_TIMEOUT',
    'UND_ERR_CONNECT_TIMEOUT',
    'UND_ERR_HEADERS_TIMEOUT',
    'UND_ERR_SOCKET',
]);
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
// A timeout of the network, RxJS's timeout(), is an error named TimeoutError, with no code.
function networkOf(link) {
    if ('code' in link && typeof link.code === 'string' && NETWORK_CODES.has(link.code)) {
        return link.code;
    }
    if ('name' in link && link.name === 'TimeoutError')
        return 'a timeout';
    return undefined;
}
const isText = (link, key) => typeof Object.getOwnPropertyDescriptor(link, key)?.value === 'string';
