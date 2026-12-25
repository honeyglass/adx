import { firstIn, isHttpResponse } from "./refused.cause.js";
import { accessRefused, internalError, networkFailed, serverBusy, serverRefused, systemRefused, } from "./issues.js";
import { ACCESS_STATUSES, BUSY_STATUSES, NETWORK_CODES } from "./limits.js";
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
export const pathErrorOf = (error) => firstIn(error, link => (isPathError(link) ? link : undefined));
function networkOf(link) {
    if ('code' in link && typeof link.code === 'string' && NETWORK_CODES.has(link.code)) {
        return link.code;
    }
    if ('name' in link && link.name === 'TimeoutError')
        return 'a timeout';
    return undefined;
}
const isText = (link, key) => typeof Object.getOwnPropertyDescriptor(link, key)?.value === 'string';
