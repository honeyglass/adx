/**
 * The constants of core/.
 *
 * CHAIN_LIMIT: how many errors of a cause chain status() reads.
 * STDIN_LIMIT: how many characters of stdin `--json -` takes, counted as code points.
 * SAID_LINES, SAID_CHARACTERS: how much of what the other side of a failed run or request said
 * its message quotes (decision 100).
 *
 * @example if (depth === CHAIN_LIMIT) return undefined;
 */

/** Ten, as causeText of @honeyglass/utils reads, so a cause that names itself ends. */
export const CHAIN_LIMIT = 10;

/** A mebibyte of text, far beyond the input of any command, so only a mistake reaches it. */
export const STDIN_LIMIT = 1_048_576;

/** Twenty: the last lines of the other side's text hold the error, and a message stays short. */
export const SAID_LINES = 20;

/**
 * Two thousand characters of those lines, counted in the text before it is quoted, so one long
 * line keeps only its end; a character written as its bytes takes up to 16 characters in quotes.
 */
export const SAID_CHARACTERS = 2_000;
