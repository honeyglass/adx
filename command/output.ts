import { callStep, missingValue, notInListAt, withValues } from '#core';
import type { Issue, Token } from '#core';
import type { Answered } from './answered.ts';
import { listedAnswer } from './listed.ts';
import { OUTPUT_FORMS, OUTPUT_OPTION } from './limits.ts';
import { repeatedOption } from './issues.ts';

export type Form = (typeof OUTPUT_FORMS)[number]['value'];

export function formOf(
  tokens: readonly Token[],
  tool: string,
):
  | { tokens: Token[]; form: Form | undefined }
  | { answered: Answered }
  | { issues: [Issue, ...Issue[]] } {
  const { rest, values } = taken(tokens);
  if (values.length === 0) return { tokens: rest, form: undefined };
  const [value, ...more] = values;
  const [issue, ...issues] = [
    ...(value === undefined || isForm(value) ? [] : [outside(value, tool)]),
    ...(value === undefined && rest.length > 0 ? [alone(tool)] : []),
    ...more.map(() => repeatedOption.at(OUTPUT_OPTION, `--${OUTPUT_OPTION} came twice`)),
  ];
  if (issue !== undefined) return { issues: [issue, ...issues] };
  if (value !== undefined && isForm(value)) return { tokens: rest, form: value };
  return { answered: listedAnswer(OUTPUT_OPTION, { values: OUTPUT_FORMS }) };
}

function taken(tokens: readonly Token[]) {
  const rest: Token[] = [];
  const values: (string | undefined)[] = [];
  let waiting = false;
  for (const token of tokens) {
    if (waiting && token.kind === 'positional') {
      values.push(token.value);
      waiting = false;
      continue;
    }
    if (waiting) values.push(undefined);
    waiting = token.kind === 'option' && token.name === OUTPUT_OPTION && token.inlineValue !== true;
    if (token.kind === 'option' && token.name === OUTPUT_OPTION && waiting === false) {
      values.push(token.value ?? '');
    }
    if (token.kind !== 'option' || token.name !== OUTPUT_OPTION) rest.push(token);
  }
  if (waiting) values.push(undefined);
  return { rest, values };
}

const listing = (tool: string) =>
  callStep('lists the forms of the answer', [tool, `--${OUTPUT_OPTION}`]);

const outside = (value: string, tool: string) =>
  withValues(notInListAt([OUTPUT_OPTION], value), OUTPUT_FORMS).next(listing(tool));

const alone = (tool: string) => {
  const message = `--${OUTPUT_OPTION} came without a value, and the call asks more than its forms`;
  return withValues(missingValue.at(OUTPUT_OPTION, message), OUTPUT_FORMS).next(listing(tool));
};

const isForm = (value: string): value is Form => OUTPUT_FORMS.some(form => form.value === value);
