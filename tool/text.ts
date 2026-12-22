/**
 * The terminal form of an answer, for a person at a terminal.
 *
 * textOf: the keys of the JSON in its order: a head of four lines, ok, code, action and state,
 * then the blocks result, issues and next, each only when it holds something: result not when it
 * is null or its text is empty, issues and next not when they hold no entry.
 * columns: rows of two columns, the first padded, as the start answer shows its commands.
 *
 * The text leaves for the terminal here, so here every control character is escaped, in a
 * message, a path and a result alike: a terminal runs an escape sequence it is sent. Only the line
 * break and the tab stay, since the layout needs them.
 *
 * @example process.stdout.write(textOf(answer));
 */
import { escaped, oneLine } from '#command';
import type { LineStep } from '#command';
import { isRecord } from '#core';
import type { Answer, AnswerIssue } from '#core';
import { COLUMN_GAP, CONTROL, GAP } from './limits.ts';

/**
 * @param answer - the answer of the call
 * @param shown - the command's own text of its result, if it has one
 * @returns the text for the terminal, one empty line between two blocks, every control character
 *   escaped
 */
export function textOf(answer: Answer<unknown, LineStep>, shown?: (result: unknown) => string) {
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

const headText = ({ ok, code, action, state }: Answer<unknown, LineStep>) =>
  rowsText([
    ['ok', String(ok)],
    ['code', code],
    ['action', action],
    ['state', state],
  ]);

// The text the command has of its own, else one field on a line, else the JSON of the value. No
// result prints no block, as the JSON says null, and neither does a result whose text is empty,
// such as "" or a text of the command that is '', while the JSON keeps that result.
function resultText(result: unknown, shown: ((result: unknown) => string) | undefined) {
  if (result === null) return '';
  const fields = isRecord(result) ? Object.entries(result) : [];
  const text =
    shown?.(result) ??
    (fields.length > 0
      ? rowsText(fields.map(([key, value]) => [key, valueText(value)]))
      : valueText(result));
  return text === '' ? '' : `result:\n${lineOf(indented(text))}`;
}

// A block of entries prints its key, then each entry indented by two, one empty line between two
// entries; no entry prints no block.
function blockText(key: string, entries: readonly string[]) {
  if (entries.length === 0) return '';
  return `${key}:\n${entries.map(indented).join('\n')}`;
}

// The values stand in one row, as a listing answer prints them, so a line break or a tab in one
// is escaped here; the JSON holds the description of each.
function issueText({ code, path, message, hint, values, next }: AnswerIssue<LineStep>) {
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

// A line break or a tab in a step would break its lines, so both are escaped here, as every other
// control character is.
function stepText({ description, command, requires }: LineStep) {
  return rowsText([
    ['description', oneLine(description)],
    ['command', command === undefined ? undefined : oneLine(command)],
    ['requires', requires === undefined ? undefined : oneLine(requires.join(', '))],
  ]);
}

// Each key with a value, padded to the longest of them; a value keeps its line breaks.
function rowsText(rows: readonly (readonly [string, string | undefined])[]) {
  const present = rows.filter((row): row is readonly [string, string] => row[1] !== undefined);
  const width = Math.max(...present.map(([key]) => key.length)) + GAP;
  return present.map(([key, value]) => `${key.padEnd(width)}${value}\n`).join('');
}

// Every line that is not empty moves right by two, so a block shows what belongs to its key.
const indented = (text: string) =>
  text
    .split('\n')
    .map(line => (line === '' ? line : `  ${line}`))
    .join('\n');

// A text that does not end its last line gets the line break the terminal needs.
const lineOf = (text: string) => (text.endsWith('\n') ? text : `${text}\n`);

const valueText = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

/**
 * @param rows - the first column and the second of each row
 * @returns one indented line per row, the first column padded to the longest
 */
export function columns(rows: readonly [string, string][]) {
  const width = Math.max(0, ...rows.map(([left]) => left.length)) + COLUMN_GAP;
  return rows.map(([left, right]) => `  ${left.padEnd(width)}${right}`.trimEnd() + '\n').join('');
}
