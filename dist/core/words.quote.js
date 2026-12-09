/**
 * A text in quotes for the shell that shows only characters that show.
 *
 * shows: whether every character of a text shows as itself.
 * quoted: the text in single quotes when it shows, else in `$'...'` with the bytes of every other
 * character.
 *
 * A character shows by its properties, its Unicode general category and
 * Default_Ignorable_Code_Point, so a character nobody named, such as a new control or a
 * zero-width one, goes as its bytes. Not every shell reads `$'...'`: dash does not. No form holds
 * NUL, which no argument can hold.
 *
 * @example quoted('bidi\u202eevil'); // $'bidi\342\200\256evil'
 */
import { SHOWING } from "./limits.js";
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
export const shows = (text) => SHOWING.test(text);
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
export function quoted(given) {
    const text = given.toWellFormed();
    if (shows(text))
        return `'${text.replaceAll("'", "'\\''")}'`;
    return `$'${[...text].map(inAnsiC).join('')}'`;
}
function inAnsiC(char) {
    if (char === '\\' || char === "'")
        return `\\${char}`;
    if (shows(char))
        return char;
    return bytesOf(char)
        .map(byte => `\\${byte.toString(8).padStart(3, '0')}`)
        .join('');
}
// The bytes of one character in UTF-8, by ECMAScript's own encoder: encodeURIComponent writes
// each as %XX, and leaves only letters, digits and -_.!~*'() as they are, all of which show, so
// a character that reaches it is written whole. A well-formed text never makes it throw.
const bytesOf = (char) => encodeURIComponent(char)
    .split('%')
    .slice(1)
    .map(hex => Number.parseInt(hex, 16));
