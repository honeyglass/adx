/**
 * The answer of an option given without its value: the values it takes (rule 13).
 *
 * listed: the values of a source, the names an existing() answers, or the refusal that names
 * what the list needs first.
 *
 * A key of a list names the list instead, since its keys may be too many to print, or lie on a
 * server: the field came without a value, and the issue names the call that lists them. The
 * other values of the call stand in their own lists first, so the source gets only those.
 *
 * @example const answer = await listed(command, 'lang', { given, checked });
 */
import { missingValue } from '#core';
import type { Issue, Known, Listed, Sourced } from '#core';
import { asked } from './ask.ts';
import { listStep, optionText } from './liststep.ts';
import { missingIssues } from './missing.ts';
import { judged } from './outside.ts';

export async function listed(command: Sourced, field: string, called: Known): Promise<Listed> {
  const { issues, needed: before, accepted } = await judged(command, called, asked);
  const known = { given: called.given, checked: accepted };
  const [wrong, ...others] = [...issues, ...(await missingIssues(command, before, known))];
  if (wrong !== undefined) return { issues: [wrong, ...others] };
  const answer = await asked(command, field, known.checked);
  switch (answer.kind) {
    case 'values':
      return { values: answer.values };
    case 'existing':
      return { existing: answer.names };
    case 'requires': {
      const needed = new Map(answer.fields.map(name => [name, field]));
      const [first, ...rest] = await missingIssues(command, needed, known);
      return first === undefined ? { values: [] } : { issues: [first, ...rest] };
    }
    default:
      return { issues: [withoutValue(command, field, known)] };
  }
}

// The list of a key names the call that lists its keys; a field without a source names none.
function withoutValue(command: Sourced, field: string, known: Known): Issue {
  const issue = missingValue.at(field, `${optionText(command, field)} came without a value`);
  const step = listStep(command, field, known.given);
  return step === undefined ? issue : issue.next(step);
}
