/** @param close - what closes the thing; it runs once, by release or by a signal */
export declare function hold(close: () => void): () => void;
/**
 * @param close - what closes the thing, such as the removal of the directory of a run
 * @returns the function that closes it once and forgets it
 */
export declare function watched(close: () => void): () => void;
export declare function endOnSignals(): void;
