import { SHOWING } from "./limits.js";
const shows = (text) => SHOWING.test(text);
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
    // Octal, not `\x`: ksh 93 reads more than two hex digits after it, so the next sign would join.
    return bytesOf(char)
        .map(byte => `\\${byte.toString(8).padStart(3, '0')}`)
        .join('');
}
const bytesOf = (char) => encodeURIComponent(char)
    .split('%')
    .slice(1)
    .map(hex => Number.parseInt(hex, 16));
