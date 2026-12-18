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
