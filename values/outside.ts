/**
 * The values of a call checked against the lists of their sources, after the schema passed.
 *
 * judged: what the sources say of the given fields, and which missing fields they need first.
 * needsRefused: whether the fields a source needs first refuse the call.
 * outside: the issues of judged, and one MISSING_VALUE issue per missing field a list needs first.
 * isListed: whether a list holds a value.
 *
 * Where the source of a field answers possible values, another source gets the value the caller
 * gave only once it is one of them, so a value refused here reaches no source, nor a server.
 *
 * Only a field the caller gave is checked: a default is the tool's own choice, and reaches a source
 * as it is. The source existing() and a key of a list refuse no value here.
 *
 * @example const issues = await outside(command, { given, checked: input });
 */
import { notInListAt, withValues } from '#core';
import type { Issue, Known, Path, PossibleValue, Sourced } from '#core';
import { asked } from './ask.ts';
import type { Asked, Asker } from './ask.ts';
import { listStepAt } from './liststep.ts';
import { missingIssues } from './missing.ts';

/**
 * judged() only names the missing fields: their issues make a refusal, whose sources send no
 * request, and the check of a step after a success is none.
 *
 * @param command - the command of the call
 * @param known - the input of the call
 * @returns the issues of the values outside their lists, and of the missing fields
 */
export async function outside(command: Sourced, known: Known): Promise<Issue[]> {
  const { issues, needed, accepted } = await judged(command, known, asked);
  const missing = await missingIssues(command, needed, { given: known.given, checked: accepted });
  return [...issues, ...missing];
}

/**
 * The given fields are judged in rounds, until a round judges none.
 *
 * A source that needs a given field not judged yet waits for it, and is asked again in the next
 * round. Where that field was refused, it adds no second issue, since the call gave the field.
 *
 * Unknown is only a field whose source adx cannot ask, since a request was held back, and one that
 * needs only unknown fields first. A source that refuses by itself makes its field refused, as it
 * refuses the real call.
 *
 * @param command - the command of the call
 * @param known - the input of the call
 * @param ask - how a source is asked: asked() itself, whose refusal refuses the call, or a function
 * that answers the refusal
 * @returns the issues, each missing field a list needs first with a field whose list needs it, the
 * accepted input, which a source may get, and the unknown fields; any other judged field is refused
 */
export async function judged(command: Sourced, known: Known, ask: Asker) {
  const open = new Set(
    command
      .fields()
      .map(({ field }) => field)
      .filter(field => Object.hasOwn(known.given, field) && command.sourceOf(field) !== undefined),
  );
  const accepted = Object.fromEntries(
    Object.entries(known.checked).filter(([field]) => open.has(field) === false),
  );
  const issues: Issue[] = [];
  const needed = new Map<string, string>();
  const unknown = new Set<string>();
  let progress = true;
  while (open.size > 0 && progress) {
    progress = false;
    for (const field of [...open]) {
      const answer = await ask(command, field, accepted);
      const names = answer.kind === 'requires' ? answer.fields : [];
      if (names.some(name => open.has(name))) continue;
      open.delete(field);
      progress = true;
      if (answer.kind === 'refused') continue;
      if (answer.kind === 'held' || (names.length > 0 && needsRefused(names, unknown) === false)) {
        unknown.add(field);
        continue;
      }
      for (const name of names) {
        if (Object.hasOwn(known.given, name) || needed.has(name)) continue;
        needed.set(name, field);
      }
      const wrong = answer.kind === 'values' ? outsideOf(command, field, known, answer) : [];
      issues.push(...wrong);
      if (names.length === 0 && wrong.length === 0) accepted[field] = known.checked[field];
    }
  }
  return { issues, needed, accepted, unknown };
}

/**
 * A source got every accepted field, so the call has accepted none of those it needs.
 *
 * @param names - the fields the source needs first
 * @param unknown - the unknown fields of the call
 * @returns whether the need refuses the call; one of unknown fields alone says nothing
 */
export const needsRefused = (names: readonly string[], unknown: ReadonlySet<string>) =>
  names.some(name => unknown.has(name) === false);

/**
 * One NOT_IN_LIST issue per value outside the list; each item of a field that holds a list is
 * checked by itself, and its issue stands at its index.
 *
 * An issue gets the list the check read, but not one a source answered after a request of the call
 * was held back, since that list may be none a server gave.
 */
function outsideOf(
  command: Sourced,
  field: string,
  known: Known,
  { values, afterHold }: Extract<Asked, { kind: 'values' }>,
) {
  const value = known.checked[field];
  const placed: [Path<string>, unknown][] = Array.isArray(value)
    ? value.map((item, index) => [[field, index], item])
    : [[[field], value]];
  return placed
    .filter(([, item]) => isListed(item, values) === false)
    .map(([path, item]) => {
      const refused = notInListAt(path, item);
      const issue = afterHold ? refused : withValues(refused, values);
      const step = listStepAt(command, issue, known.given);
      return step === undefined ? issue : issue.next(step);
    });
}

/**
 * A possible value is text, so a number stands in its list by its decimal form, and any other
 * value in none.
 *
 * @param value - one value of a field
 * @param values - the list of the field's source
 * @returns whether the list holds the value
 */
export function isListed(value: unknown, values: readonly PossibleValue[]) {
  const text = typeof value === 'number' ? `${value}` : value;
  return values.some(listed => listed.value === text);
}
