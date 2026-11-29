/**
 * A text in quotes for the shell that shows only characters that show (decision 100).
 *
 * shows: whether every character of a text shows as itself.
 * quoted: the text in single quotes when it shows, else in `$'...'` with the bytes of every other
 * character.
 *
 * A character shows when its Unicode general category is a letter (L), a decimal digit (Nd), a
 * mark of punctuation (P) or a symbol (S), or when it is the plain space, and it is no
 * Default_Ignorable_Code_Point, which takes out the four Hangul fillers that are letters and show
 * as nothing: properties, so a character nobody named, such as a new control or a zero-width one,
 * goes as its bytes. U+2800 BRAILLE PATTERN BLANK is a symbol and still shows as blank. A lone
 * surrogate has no bytes, so the text is made well formed first: it becomes U+FFFD, as a shell
 * would pass it. In `$'...'` each byte of such a character stands as `\` and three octal
 * digits: bash, zsh and ksh read those alike, while ksh 93 reads more than two hex digits after
 * `\x`, so `\xaee` would be one character there. A backslash and a single quote stand escaped.
 * Not every shell reads `$'...'`: dash does not. No form holds NUL, which no argument can hold.
 *
 * @example quoted('bidi\u202eevil'); // $'bidi\342\200\256evil'
 */
/** The characters that show: letters, decimal digits, punctuation, symbols and the plain space. */
const SHOWING = /^[[\p{L}\p{Nd}\p{P}\p{S} ]--\p{Default_Ignorable_Code_Point}]*$/v;
/** @returns whether every character of the text shows as itself */
export const shows = (text) => SHOWING.test(text);
/** @returns the text as one shell word in quotes, `'...'` or `$'...'` */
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
    return utf8(char.codePointAt(0) ?? 0)
        .map(byte => `\\${byte.toString(8).padStart(3, '0')}`)
        .join('');
}
// The bytes of one code point in UTF-8 (RFC 3629), the encoding a shell passes them in. core/
// has no encoder of the platform: TextEncoder is a name only Node declares here.
function utf8(point) {
    const tail = (shift) => 0x80 | ((point >> shift) & 0x3f);
    if (point < 0x80)
        return [point];
    if (point < 0x800)
        return [0xc0 | (point >> 6), tail(0)];
    if (point < 0x10000)
        return [0xe0 | (point >> 12), tail(6), tail(0)];
    return [0xf0 | (point >> 18), tail(12), tail(6), tail(0)];
}
