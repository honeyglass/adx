/**
 * The end of a message about a failed run or request: how long it took, and what the other side
 * said (decision 100).
 *
 * secondsPart: the seconds the run or the request took, after the fixed parts before it.
 * saidPart: the text of the other side, struck, cut to its end and quoted.
 *
 * Each secret that reached the other side, such as the token of a remote, is struck out first,
 * as it is written, so no cut leaves a part of one; a secret the other side wrote in another form,
 * such as escaped for JSON, stays. The text then keeps its last SAID_LINES lines, and of those the
 * last SAID_CHARACTERS characters; the line breaks that end the text, LF or CRLF, open no line.
 * A cut text says what it holds, such as "the last 20 of 340 lines". It goes in quotes by
 * quoted(), so a character that does not show, a line break among them, stands as its bytes and
 * the message keeps to one line. An empty text adds nothing. The text stands in the message
 * only: the hint of a code is fixed, so no text of the other side reaches it.
 *
 * @example const message = `${what}: the server answered 500${secondsPart(ms)}${saidPart(text, [token])}`;
 */
import { SAID_CHARACTERS, SAID_LINES } from "./limits.js";
import { quoted } from "./quote.js";
/** What a secret is struck out with. */
const STRUCK = '***';
/** @returns ` after 0.4 seconds`, to one decimal */
export const secondsPart = (ms) => ` after ${(ms / 1000).toFixed(1)} seconds`;
/**
 * @param text - what the other side said, whole
 * @param secrets - each value that must not show, such as the token a request carried
 * @returns ` and said '...'`, with a note when the text was cut, or '' for no text
 */
export function saidPart(text, secrets) {
    const struck = secrets
        .filter(secret => secret !== '')
        .reduce((said, secret) => said.replaceAll(secret, STRUCK), text);
    const lines = withoutBreaksAtEnd(struck).split('\n');
    if (lines.length === 1 && lines[0] === '')
        return '';
    const kept = lines.slice(-SAID_LINES).join('\n');
    const characters = [...kept];
    if (characters.length > SAID_CHARACTERS) {
        const all = [...lines.join('\n')].length;
        const tail = characters.slice(-SAID_CHARACTERS).join('');
        return ` and said, in the last ${counted(SAID_CHARACTERS)} of ${counted(all)} characters, ${quoted(tail)}`;
    }
    if (lines.length > SAID_LINES) {
        return ` and said, in the last ${SAID_LINES} of ${counted(lines.length)} lines, ${quoted(kept)}`;
    }
    return ` and said ${quoted(kept)}`;
}
const counted = (count) => count.toLocaleString('en-US');
// By index from the end, LF and a CR before it: a regex such as /(?:\r?\n)+$/ tries every line
// break of a long run and grows with the square of the text, which a server chooses.
function withoutBreaksAtEnd(text) {
    let end = text.length;
    while (text[end - 1] === '\n')
        end -= text[end - 2] === '\r' ? 2 : 1;
    return text.slice(0, end);
}
