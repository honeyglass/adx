/**
 * --output of every call: the form of the answer, text or JSON, whatever stdout is.
 *
 * Form, formOf: the two forms, and the tokens of a call without --output, with the form it
 * forces, its values when it came alone, or an issue per mistake in it.
 *
 * The form is no part of a command, so --output is taken out before the words are routed, and
 * the start answer, a group, `schema` and every command take it alike. Its value stands in an
 * allow-list: any other value is refused, so the call never falls back to the other form without
 * saying so. Given without a value as the whole call, `tool --output`, it lists its values (rule
 * 13); without a value beside anything else, it is refused and names that call. Either refusal
 * names the two forms as its values.
 *
 * @example const read = formOf(around.tokens, spec.name);
 */
import { callStep, missingValue, notInListAt, withValues } from '#core';
import type { Issue, Token } from '#core';
import type { Answered } from './answered.ts';
import { listedAnswer } from './listed.ts';
import { OUTPUT_FORMS, OUTPUT_OPTION } from './limits.ts';
import { repeatedOption } from './issues.ts';

export type Form = (typeof OUTPUT_FORMS)[number]['value'];

/**
 * @param tokens - every token of the call
 * @param tool - the name of the tool, the first word of the call that lists the forms
 * @returns the tokens without --output and its value, and the form it forces; or the answer
 * that lists the forms; or the issues of a value outside the list and of a second --output
 */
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

// An --output without `=` takes the next word as its value; with none it came alone.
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

// A call that lists the forms asks nothing else, as an option of a field that lists its values.
const alone = (tool: string) => {
  const message = `--${OUTPUT_OPTION} came without a value, and the call asks more than its forms`;
  return withValues(missingValue.at(OUTPUT_OPTION, message), OUTPUT_FORMS).next(listing(tool));
};

const isForm = (value: string): value is Form => OUTPUT_FORMS.some(form => form.value === value);
