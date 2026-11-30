/**
 * The constants of remote/.
 *
 * RETRIES, PAUSE_MS: how often a read is tried again, and the first pause before it (decision 41).
 * TIMEOUT_MS, ANSWER_BYTES, REDIRECTS: adx's highest value of each limit of a remote, which
 * holds when the tool leaves it out: one try, the largest answer, and the redirects a public
 * remote follows (decision 99).
 *
 * @example repeat({ count: RETRIES + 1, delay: count => line.pause(remote, PAUSE_MS * 2 ** (count - 1)) });
 */
/** Three: a read is tried again up to three times, on a network error, a 429 or a 503. */
export declare const RETRIES = 3;
/** A fifth of a second; each further pause is twice the one before, 1.4 s in all. */
export declare const PAUSE_MS = 200;
/** Thirty seconds: a server that takes longer for one answer counts as not reached. */
export declare const TIMEOUT_MS = 30000;
/** Five: a public remote follows at most five redirects in one try. */
export declare const REDIRECTS = 5;
/** Sixteen MiB, far beyond the JSON of any one answer, so only a mistake reaches it. */
export declare const ANSWER_BYTES = 16777216;
