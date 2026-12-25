import { urlNotAllowed } from "./issues.js";
import { quoted } from "./words.quote.js";
import { refusedWith } from "./refused.js";
import { NOTHING_CHANGED } from "./limits.js";
export const timeoutError = () => new DOMException('the request ran past its timeout', 'TimeoutError');
export const noMockLead = (name) => `the remote ${name} has no mock in this test`;
export const kitMark = (token) => ` [kit ${token}]`;
export function publicAddressOf(address, network, place) {
    const parsed = address.isWellFormed() ? network.parse(address) : undefined;
    const problem = parsed === undefined ? 'is no URL' : publicProblem(parsed, network);
    if (parsed !== undefined && problem === undefined)
        return withoutFragment(parsed);
    // A text that is no URL has no parts to tell a password by, so it is not repeated at all.
    const said = parsed === undefined ? undefined : withoutUser(parsed);
    // A server's text stands in quotes, here and in remote/, else it could pass for words of adx.
    const message = place.from === undefined
        ? `${said ?? 'the value'} ${problem}`
        : `${place.from}: the URL a redirect led on to ${problem}${said === undefined ? '' : `: ${quoted(said)}`}`;
    throw refusedWith([urlNotAllowed.issue(message).at(place.at)], NOTHING_CHANGED);
}
const withoutFragment = (address) => address.href.slice(0, address.href.length - address.hash.length);
export const withoutUser = (address) => address.username === '' && address.password === ''
    ? withoutFragment(address)
    : `${address.protocol}//***@${address.host}${address.pathname}${address.search}`;
function publicProblem(address, network) {
    if (address.protocol !== 'https:')
        return 'is no https URL';
    if (address.host !== address.hostname)
        return 'names a port other than 443';
    if (address.username !== '' || address.password !== '')
        return 'holds a user or a password';
    if (network.isPublic(address.hostname) === false)
        return 'is no public address';
    return undefined;
}
