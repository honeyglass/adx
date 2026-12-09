/**
 * When an answer is a long list or a large document, as adx and its kit judge it.
 *
 * LONG_LIST, LARGE_OUTPUT: the two limits.
 * largeness: what of the two an answer is, in words, so adx refuses a read without `output` that
 * gives it, and the kit's probe "large outputs" names the same.
 *
 * The bytes are those of the text as written, counted in UTF-8 here, so command/ needs no module
 * of Node and both judges count alike.
 *
 * @example const said = largeness(result, `${JSON.stringify({ ok: true, result })}\n`);
 */
/** More entries than fifty in one array of an answer make a long list. */
export declare const LONG_LIST = 50;
/** More bytes than 8 KiB make a large output. */
export declare const LARGE_OUTPUT = 8192;
/**
 * @param result - the result of the answer
 * @param written - the answer as stdout carries it
 * @returns each limit the answer passes, such as `an array of 60 entries`, none when it is small
 */
export declare function largeness(result: unknown, written: string): string[];
