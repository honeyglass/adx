/**
 * What shows, decided by properties of a character, never by a list of characters.
 *
 * A character shows when its Unicode general category is a letter (L), a mark (M), a number (N),
 * punctuation (P) or a symbol (S), or when it is the plain space, and it is no
 * Default_Ignorable_Code_Point, which takes out the four Hangul fillers that are letters and show
 * as nothing, and marks such as U+034F COMBINING GRAPHEME JOINER. A mark shows on the character
 * before it, so a decomposed `ü` or the vowel signs of Devanagari stand as they are; a mark that
 * starts a value, or follows a character written escaped, lies on the quote or the escape before
 * it. U+2800 BRAILLE PATTERN BLANK, a symbol, and U+16FE4 KHITAN SMALL SCRIPT FILLER, a mark,
 * still show as nothing: no property closes them without closing letters or vowel signs.
 *
 * @returns whether every character of the text shows as itself
 */
export declare const shows: (text: string) => boolean;
/**
 * One shell word in quotes, each character that does not show written as its bytes.
 *
 * A lone surrogate has no bytes, so the text is made well formed first: it becomes U+FFFD, as a
 * shell would pass it. In `$'...'` each byte of such a character stands as `\` and three octal
 * digits: bash, zsh and ksh read those alike, while ksh 93 reads more than two hex digits after
 * `\x`, so `\xaee` would be one character there. A backslash and a single quote stand escaped.
 *
 * @returns the text as one shell word in quotes, `'...'` or `$'...'`
 */
export declare function quoted(given: string): string;
