import { SAID_CHARACTERS, SAID_LINES, STRUCK } from "./limits.js";
import { quoted } from "./words.quote.js";
export const secondsPart = (ms) => ` after ${(ms / 1000).toFixed(1)} seconds`;
export function saidPart(text, secrets) {
    // Struck before the cut, since a cut through a secret would leave a part of it.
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
// By index: a regex such as /(?:\r?\n)+$/ takes time that grows with the square of the text, which
// a server chooses.
function withoutBreaksAtEnd(text) {
    let end = text.length;
    while (text[end - 1] === '\n')
        end -= text[end - 2] === '\r' ? 2 : 1;
    return text.slice(0, end);
}
