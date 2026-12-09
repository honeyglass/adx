import { urlNotAllowed } from "./issues.js";
import { atField } from "./issue.js";
import { quoted } from "./words.quote.js";
import { refusedWith } from "./refused.js";
import { NOTHING_CHANGED } from "./limits.js";
/**
 * The error of a request past its time: a DOMException named TimeoutError, as fetch raises it.
 *
 * issueOf() reads it as a timeout by that name. node/ raises it for a response that came too
 * late, remote/ for a hop with no time left.
 */
export const timeoutError = () => new DOMException('the request ran past its timeout', 'TimeoutError');
/** @returns the start of the message of a request to the remote that no mock answers */
export const noMockLead = (name) => `the remote ${name} has no mock in this test`;
/**
 * @returns the end of that message, with the token the kit closed the network with, so the kit
 * tells it from a refusal a program prints
 */
export const kitMark = (token) => ` [kit ${token}]`;
/**
 * The URL of one hop of a public remote, checked by its text: the address the host writes
 * cannot change, while a name is checked where the request connects.
 *
 * A public remote reads only https on port 443, with no user, at an address that is public: an
 * address the host writes is checked by its text, and a name where node/network.ts connects, so
 * no answer of a resolver gets past it.
 *
 * The URL a redirect led on to is the server's text, so its message names the first request
 * as its fixed part and quotes the URL after it.
 *
 * @param address - the whole URL a field of the call named, or one a redirect led to
 * @param network - the parser of the call, and its definition of a public address
 * @param place - the field that named the URL, with the parts below it, where the refusal
 * stands, and the first request of a redirect, such as `GET https://jobs.example.com/1 of the web`
 * @returns the URL as the parser writes it, without its fragment, which is never sent
 * @throws a refusal URL_NOT_ALLOWED at the field for a URL a public remote does not read
 */
export function publicAddressOf(address, network, place) {
    const parsed = address.isWellFormed() ? network.parse(address) : undefined;
    const problem = parsed === undefined ? 'is no URL' : publicProblem(parsed, network);
    if (parsed !== undefined && problem === undefined)
        return withoutFragment(parsed);
    const said = parsed === undefined ? undefined : withoutUser(parsed);
    const message = place.from === undefined
        ? `${said ?? 'the value'} ${problem}`
        : `${place.from}: the URL a redirect led on to ${problem}${said === undefined ? '' : `: ${quoted(said)}`}`;
    throw refusedWith([atField(urlNotAllowed.issue(message), place.at)], NOTHING_CHANGED);
}
const withoutFragment = (address) => address.href.slice(0, address.href.length - address.hash.length);
/**
 * A message repeats no user or password: an answer may land in a log. A text that is no URL has
 * no parts to tell them by, so it is not repeated at all.
 *
 * @returns the URL as a message shows it, without its fragment
 */
export const withoutUser = (address) => address.username === '' && address.password === ''
    ? withoutFragment(address)
    : `${address.protocol}//***@${address.host}${address.pathname}${address.search}`;
// An allow-list of one of each: https, its own port, no user, and a public address.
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
