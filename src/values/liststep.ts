/**
 * The call that lists the values of a field, which adx derives for a field with a source.
 *
 * listStep: the step to that call, carrying the fields of the call it answers.
 * listStepAt: the same for an issue, only where the list helps it.
 * optionText: how a message names the field, by its option, or by name for a field of --input.
 *
 * A key of a list is listed by the list command; any other source by the field's own option
 * given without a value (rule 13), so a field of --input, which has no option, gets no step. The
 * step takes the fields of the call that its command has under the same name, as values from the
 * call, but never the listed field itself.
 *
 * @example issue.command(listStep(command, 'lang', known.given));
 */
import { commandStep, partsOfStep, raisedBy } from '../core/index.ts';
import type { Issue, Known, Sourced, Step } from '../core/index.ts';
import { refOf } from './ref.ts';

/**
 * @param command - the command whose field it is
 * @param field - the field
 * @param given - the input of the call as its caller gave it
 * @returns the step, or undefined for a field without a source or without an option
 */
export function listStep(command: Sourced, field: string, given: Known['given']): Step | undefined {
  const source = command.sourceOf(field);
  if (source === undefined) return undefined;
  const call = Object.fromEntries(Object.entries(given).filter(([key]) => key !== field));
  const ref = refOf(source);
  // The list is a command of its own, which values/ reaches only through a step to it.
  const list = ref === undefined ? undefined : partsOfStep(ref.list.step())?.target;
  if (list !== undefined) return commandStep(list, {}, { fromCall: call });
  if (command.fields().find(one => one.field === field)?.option === undefined) return undefined;
  return commandStep<Record<string, unknown>, string>(command, {}, { fromCall: call }).lists(field);
}

/**
 * The list of a field helps an issue at the field itself, and at one item of a field that holds
 * a list, since the list says what each item may be; an issue at a deeper part gets no step,
 * such as one at cv.pages. A field holds a list when the call gave it one, as outside.ts checks
 * each item of every list a call gives. An issue the source of that field raised gets none
 * either: the call that lists the field is the call that refused with it.
 *
 * @param command - the command whose field it is
 * @param issue - the issue, with the place it stands at
 * @param given - the input of the call as its caller gave it
 * @returns the step that lists the field's values, or undefined
 */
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
