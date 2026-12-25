import { escaped, oneLine } from '#command';
import type { LineStep } from '#command';
import { isRecord } from '#core';
import type { Answer, AnswerIssue } from '#core';
import { COLUMN_GAP, CONTROL, GAP } from './limits.ts';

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

function blockText(key: string, entries: readonly string[]) {
  if (entries.length === 0) return '';
  return `${key}:\n${entries.map(indented).join('\n')}`;
}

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

function stepText({ description, command, requires }: LineStep) {
  return rowsText([
    ['description', oneLine(description)],
    ['command', command === undefined ? undefined : oneLine(command)],
    ['requires', requires === undefined ? undefined : oneLine(requires.join(', '))],
  ]);
}

function rowsText(rows: readonly (readonly [string, string | undefined])[]) {
  const present = rows.filter((row): row is readonly [string, string] => row[1] !== undefined);
  const width = Math.max(...present.map(([key]) => key.length)) + GAP;
  return present.map(([key, value]) => `${key.padEnd(width)}${value}\n`).join('');
}

const indented = (text: string) =>
  text
    .split('\n')
    .map(line => (line === '' ? line : `  ${line}`))
    .join('\n');

const lineOf = (text: string) => (text.endsWith('\n') ? text : `${text}\n`);

const valueText = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

export function columns(rows: readonly [string, string][]) {
  const width = Math.max(0, ...rows.map(([left]) => left.length)) + COLUMN_GAP;
  return rows.map(([left, right]) => `  ${left.padEnd(width)}${right}`.trimEnd() + '\n').join('');
}
