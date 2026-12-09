/**
 * The constants of remote/.
 *
 * RETRIES, PAUSE_MS: how often a read is tried again, and the first pause before it.
 * TIMEOUT_MS, RESPONSE_BYTES, REDIRECTS: adx's highest value of each limit of a remote, which
 * holds when the tool leaves it out: one try, the largest response, and the redirects a public
 * remote follows.
 * HIGHEST, LIMIT_KEYS: those three values by the key a remote sets them in, and the three keys.
 * SCHEMES, LOOPBACK_HOSTS, TOKEN_CHARACTERS: the schemes adx sends to, the hosts of the machine
 * itself, and what a token may hold.
 * RETRY_STATUSES, REDIRECT_STATUSES, RESPONSE_TYPES: the statuses a read is tried again on, those
 * that lead on to another URL, and the forms a public read answers in.
 * OUTCOMES: each outcome of a request with the words a state names it by.
 *
 * @example repeat({ count: RETRIES + 1, delay: count => line.pause(remote, PAUSE_MS * 2 ** (count - 1)) });
 */
import type { Sent } from './line.ts';
/** Three: a read is tried again up to three times, on a network error, a 429 or a 503. */
export declare const RETRIES = 3;
/** A fifth of a second; each further pause is twice the one before, 1.4 s in all. */
export declare const PAUSE_MS = 200;
/** Thirty seconds: a server that takes longer for one response counts as not reached. */
export declare const TIMEOUT_MS = 30000;
/** Five: a public remote follows at most five redirects in one try. */
export declare const REDIRECTS = 5;
/** Sixteen MiB, far beyond the JSON of any one response, so only a mistake reaches it. */
export declare const RESPONSE_BYTES = 16777216;
/** The schemes adx sends to: an allow-list, which only the person widens. */
export declare const SCHEMES: Set<string>;
/**
 * The hosts of the machine itself, as the WHATWG parser writes them: an allow-list by exact
 * host, so `127.0.0.1.example.com` is none, and only the person widens it.
 */
export declare const LOOPBACK_HOSTS: Set<string>;
/** Visible ASCII, what a header value may hold (RFC 9110, field-vchar without obs-text). */
export declare const TOKEN_CHARACTERS: RegExp;
/** adx's highest value of each limit, which a tool may only lower. */
export declare const HIGHEST: {
    timeout: number;
    bytes: number;
    redirects: number;
};
export declare const LIMIT_KEYS: readonly ["timeout", "bytes", "redirects"];
/** The statuses a read is tried again on; the guide's busy row holds more, but only these wait. */
export declare const RETRY_STATUSES: Set<number>;
/** The statuses that lead on to the URL of their `location` (RFC 9110, section 15.4). */
export declare const REDIRECT_STATUSES: Set<number>;
/** The two forms a public read answers in: an allow-list, which only the person widens. */
export declare const RESPONSE_TYPES: Set<string>;
/** Each outcome with the words a state names it by, in the order the state lists them. */
export declare const OUTCOMES: readonly [Sent['outcome'], string][];
