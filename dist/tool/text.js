import { escaped, oneLine } from '#command';
import { isRecord } from '#core';
import { COLUMN_GAP, CONTROL, GAP } from "./limits.js";
export function textOf(answer, shown) {
    const blocks = [
        headText(answer),
        resultText(answer.result, shown),
        blockText('issues', answer.issues.map(issueText)),
        blockText('next', answer.next.map(stepText)),
    ];
    return blocks
        .filter(block => block !== '')
        .join('\n')
        .replace(CONTROL, escaped);
}
const headText = ({ ok, code, action, state }) => rowsText([
    ['ok', String(ok)],
    ['code', code],
    ['action', action],
    ['state', state],
]);
function resultText(result, shown) {
    if (result === null)
        return '';
    const fields = isRecord(result) ? Object.entries(result) : [];
    const text = shown?.(result) ??
        (fields.length > 0
            ? rowsText(fields.map(([key, value]) => [key, valueText(value)]))
            : valueText(result));
    return text === '' ? '' : `result:\n${lineOf(indented(text))}`;
}
function blockText(key, entries) {
    if (entries.length === 0)
        return '';
    return `${key}:\n${entries.map(indented).join('\n')}`;
}
function issueText({ code, path, message, hint, values, next }) {
    const rows = rowsText([
        ['code', code],
        ['path', path],
        ['message', message],
        ['hint', hint],
        [
            'values',
            values === undefined ? undefined : oneLine(values.map(({ value }) => value).join(', ')),
        ],
    ]);
    return `${rows}${blockText('next', next.map(stepText))}`;
}
function stepText({ description, command, requires }) {
    return rowsText([
        ['description', oneLine(description)],
        ['command', command === undefined ? undefined : oneLine(command)],
        ['requires', requires === undefined ? undefined : oneLine(requires.join(', '))],
    ]);
}
function rowsText(rows) {
    const present = rows.filter((row) => row[1] !== undefined);
    const width = Math.max(...present.map(([key]) => key.length)) + GAP;
    return present.map(([key, value]) => `${key.padEnd(width)}${value}\n`).join('');
}
const indented = (text) => text
    .split('\n')
    .map(line => (line === '' ? line : `  ${line}`))
    .join('\n');
const lineOf = (text) => (text.endsWith('\n') ? text : `${text}\n`);
const valueText = (value) => (typeof value === 'string' ? value : JSON.stringify(value));
export function columns(rows) {
    const width = Math.max(0, ...rows.map(([left]) => left.length)) + COLUMN_GAP;
    return rows.map(([left, right]) => `  ${left.padEnd(width)}${right}`.trimEnd() + '\n').join('');
}
