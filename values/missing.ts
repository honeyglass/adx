import { $try } from '@honeyglass/utils/ts';
import { isHeld, missingValue, refusing, step, withHint, withValues } from '#core';
import type { Issue, Known, Sourced } from '#core';
import { asked } from './ask.ts';
import { listStep, optionText } from './liststep.ts';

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

function firstNeeded(command: Sourced, issue: Issue, field: string, first: readonly string[]) {
  const names = first.map(name => optionText(command, name)).join(' and ');
  const hint = `Give ${names} first: the values of ${optionText(command, field)} depend on it`;
  return withHint(issue.next(step(`gives ${names} first`)), hint);
}
