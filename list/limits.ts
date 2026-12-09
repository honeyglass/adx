/**
 * The constants of list/.
 *
 * OFFSET: the form of a cursor paged reads as an offset.
 *
 * @example if (OFFSET.test(cursor)) return Number(cursor);
 */

/** An allow-list: the offsets paged names, a decimal number without a sign or a leading zero. */
export const OFFSET = /^[1-9][0-9]*$/;
