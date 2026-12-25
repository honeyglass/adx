import { commandStep, partsOfStep, raisedBy } from '#core';
import type { Issue, Known, Sourced, Step } from '#core';
import { refOf } from './ref.ts';

export function listStep(command: Sourced, field: string, given: Known['given']): Step | undefined {
  const source = command.sourceOf(field);
  if (source === undefined) return undefined;
  const call = Object.fromEntries(Object.entries(given).filter(([key]) => key !== field));
  const ref = refOf(source);
  const list = ref === undefined ? undefined : partsOfStep(ref.list.step())?.target;
  if (list !== undefined) return commandStep(list, {}, { fromCall: call });
  if (command.fields().find(one => one.field === field)?.option === undefined) return undefined;
  return commandStep<Record<string, unknown>, string>(command, {}, { fromCall: call }).lists(field);
}

export function listStepAt(
  command: Sourced,
  issue: Issue,
  given: Known['given'],
): Step | undefined {
  const [field, item, ...deeper] = issue.path ?? [];
  if (typeof field !== 'string' || deeper.length > 0 || raisedBy(issue) === field) return undefined;
  const holdsList = Array.isArray(given[field]);
  if (item !== undefined && (typeof item !== 'number' || holdsList === false)) return undefined;
  return listStep(command, field, given);
}

export function optionText(command: Sourced, field: string) {
  const option = command.fields().find(one => one.field === field)?.option;
  return option === undefined ? field : `--${option}`;
}
