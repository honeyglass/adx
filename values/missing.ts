/**
 * The refusal of the fields a list needs first: one MISSING_VALUE issue per field.
 *
 * missingIssues: the issues, each with the call that lists its field's values, where one does, and
 * with the values themselves where the source gave a list withValues() names.
 *
 * adx names a command only when it runs as it stands. A field whose own list needs another
 * missing field gets no command, and its hint names the field to give first.
 *
 * The issues make a refusal, so each source is asked with every remote blocked. Once a request of
 * the call was held back, a source in `values` that names no field it needs counts as held back:
 * its issue names its list call and no values. adx names that call all the same, since a source
 * is to name the fields it needs before it reads, and in that live call it may read. The fields are
 * asked one after the other, so their order alone decides which sources come before the hold.
 *
 * @example const issues = await missingIssues(command, new Map([['project', 'milestone']]), known);
 */
import { $try } from '@honeyglass/utils/ts';
import { isHeld, missingValue, refusing, step, withHint, withValues } from '#core';
import type { Issue, Known, Sourced } from '#core';
import { asked } from './ask.ts';
import { listStep, optionText } from './liststep.ts';

/**
 * @param command - the command of the call
 * @param needed - each field a list needs first, with the field whose list needs it
 * @param known - the input of the call
 * @returns one issue per needed field, in the order of the map
 */
export async function missingIssues(
  command: Sourced,
  needed: ReadonlyMap<string, string>,
  known: Known,
): Promise<Issue[]> {
  const issues: Issue[] = [];
  for (const [field, by] of needed) {
    const message = `the values of ${optionText(command, by)} need ${optionText(command, field)}`;
    const issue = missingValue.at(field, message);
    const { data: answer, error } = await $try(() =>
      refusing(() => asked(command, field, known.checked)),
    );
    if (error !== null && isHeld(error) === false) throw error;
    if (answer?.kind === 'requires') {
      issues.push(firstNeeded(command, issue, field, answer.fields));
      continue;
    }
    const named = answer?.kind === 'values' ? withValues(issue, answer.values) : issue;
    const valuesStep = listStep(command, field, known.given);
    issues.push(valuesStep === undefined ? named : named.next(valuesStep));
  }
  return issues;
}

// A step without a command keeps a derived command away from the issue.
function firstNeeded(command: Sourced, issue: Issue, field: string, first: readonly string[]) {
  const names = first.map(name => optionText(command, name)).join(' and ');
  const hint = `Give ${names} first: the values of ${optionText(command, field)} depend on it`;
  return withHint(issue.next(step(`gives ${names} first`)), hint);
}
