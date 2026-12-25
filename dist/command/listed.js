import { successAnswer } from '#core';
import { oneLine } from "./escape.js";
import { GAP } from "./limits.js";
export function listedAnswer(option, listed) {
    const [label, entries] = 'values' in listed
        ? ['values', listed.values]
        : ['existing', listed.existing.map(value => ({ value }))];
    const words = entries.map(({ value }) => value);
    const width = Math.max('option'.length, label.length) + GAP;
    return {
        answer: successAnswer({ option, [label]: entries }),
        text: () => `${'option'.padEnd(width)}${option}\n${label.padEnd(width)}${oneLine(words.join(', '))}\n`,
    };
}
