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
export const RETRIES = 3;

/** A fifth of a second; each further pause is twice the one before, 1.4 s in all. */
export const PAUSE_MS = 200;

/** Thirty seconds: a server that takes longer for one response counts as not reached. */
export const TIMEOUT_MS = 30_000;

/** Five: a public remote follows at most five redirects in one try. */
export const REDIRECTS = 5;

/** Sixteen MiB, far beyond the JSON of any one response, so only a mistake reaches it. */
export const RESPONSE_BYTES = 16_777_216;

/** The schemes adx sends to: an allow-list, which only the person widens. */
export const SCHEMES = new Set(['http:', 'https:']);

/**
 * The hosts of the machine itself, as the WHATWG parser writes them: an allow-list by exact
 * host, so `127.0.0.1.example.com` is none, and only the person widens it.
 */
export const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Visible ASCII, what a header value may hold (RFC 9110, field-vchar without obs-text). */
export const TOKEN_CHARACTERS = /^[\x21-\x7e]+$/;

/** adx's highest value of each limit, which a tool may only lower. */
export const HIGHEST = { timeout: TIMEOUT_MS, bytes: RESPONSE_BYTES, redirects: REDIRECTS };

export const LIMIT_KEYS = ['timeout', 'bytes', 'redirects'] as const;

/** The statuses a read is tried again on; the guide's busy row holds more, but only these wait. */
export const RETRY_STATUSES = new Set([429, 503]);

/** The statuses that lead on to the URL of their `location` (RFC 9110, section 15.4). */
export const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/** The two forms a public read answers in: an allow-list, which only the person widens. */
export const RESPONSE_TYPES = new Set(['bytes', 'text']);

/** Each outcome with the words a state names it by, in the order the state lists them. */
export const OUTCOMES: readonly [Sent['outcome'], string][] = [
  ['responded', 'Responded'],
  ['refused', 'Refused'],
  ['pending', 'Sent without a response, may have taken effect'],
];
