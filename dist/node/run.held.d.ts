/** @param close - what closes the thing; it runs once, by release or by a signal */
export declare function hold(close: () => void): () => void;
/**
 * A thing held while the run of a declared program is live, closed on a signal or an exit.
 *
 * It listens only while such a run is live, for SIGINT, SIGTERM and SIGHUP, closes what is held
 * and takes its listeners away. Its listener stays before every listener of the process, whenever
 * the process adds one. A process with no listener of its own for the signal gets the same signal
 * again, so it ends as it would have without adx; one with a listener hears the signal once and
 * goes on, and its next run is watched like the first. An exit of the process while a run is
 * live, such as that of a bug no call awaited, closes everything held too.
 *
 * @param close - what closes the thing, such as the removal of the directory of a run
 * @returns the function that closes it once and forgets it
 */
export declare function watched(close: () => void): () => void;
export declare function endOnSignals(): void;
