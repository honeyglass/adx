/**
 * A text in quotes for the shell that shows only characters that show (decision 100).
 *
 * shows: whether every character of a text shows as itself.
 * quoted: the text in single quotes when it shows, else in `$'...'` with the bytes of every other
 * character.
 *
 * A character shows when its Unicode general category is a letter (L), a decimal digit (Nd), a
 * mark of punctuation (P) or a symbol (S), or when it is the plain space: a property, so a
 * character nobody named, such as a new control or a zero-width one, goes as its bytes. In
 * `$'...'` each byte of such a character stands as `\` and three octal digits: bash, zsh and ksh
 * read those alike, while ksh 93 reads more than two hex digits after `\x`, so `\xaee` would be
 * one character there. A backslash and a single quote stand escaped. Not every shell reads
 * `$'...'`: dash does not.
 *
 * @example quoted('bidi\u202eevil'); // $'bidi\342\200\256evil'
 */
/** @returns whether every character of the text shows as itself */
export declare const shows: (text: string) => boolean;
/** @returns the text as one shell word in quotes, `'...'` or `$'...'` */
export declare function quoted(text: string): string;
